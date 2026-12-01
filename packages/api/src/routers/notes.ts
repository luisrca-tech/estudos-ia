import { gradeSchema } from "@estudos-ia/db/content/schema";
import { note, reviewSchedule, studiedSource, studyModule, studySession } from "@estudos-ia/db/schema/index";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { z } from "zod";

import { publicProcedure, router } from "../index";
import { initialSchedule } from "../rules/review";
import { findSessionToLink } from "../rules/summary-alerts";
import { listSessions, loadSummaryNotes } from "../services/sessions";
import { moduleRef, type Db } from "../services/shared";

const noteTypeSchema = z.enum(["summary", "question", "decision", "evidence"]);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null));

const editableFields = {
  type: noteTypeSchema,
  title: z.string().trim().min(1).max(200),
  body: z.string().min(1).max(50_000).refine((value) => value.trim().length > 0, "O corpo não pode ficar vazio."),
  recallPrompt: optionalText(500),
  evidenceGrade: gradeSchema.nullish().transform((value) => value ?? null),
  sourceUrl: z
    .union([z.url(), z.literal("")])
    .nullish()
    .transform((value) => (value ? value : null)),
};

const noteColumns = {
  id: note.id,
  moduleId: note.moduleId,
  sessionId: note.sessionId,
  type: note.type,
  title: note.title,
  body: note.body,
  recallPrompt: note.recallPrompt,
  evidenceGrade: note.evidenceGrade,
  sourceUrl: note.sourceUrl,
  studiedSourceId: note.studiedSourceId,
  source: note.source,
  createdAt: note.createdAt,
  updatedAt: note.updatedAt,
};

export const createNoteInput = z.object({
  moduleId: z.uuid(),
  ...editableFields,
  sessionId: z.uuid().nullish(),
  studiedSourceId: z
    .uuid()
    .nullish()
    .transform((value) => value ?? null),
});

/** PATCH: an omitted key stays unchanged; studiedSourceId null unlinks the source. */
export const updateNoteInput = z
  .object({ id: z.uuid(), ...editableFields, studiedSourceId: z.uuid().nullable() })
  .partial()
  .required({ id: true });

/** A note can only link to a studied source of its own module. */
export function assertSourceInModule(source: { moduleId: string } | undefined, moduleId: string): void {
  if (!source) throw new TRPCError({ code: "NOT_FOUND", message: "Fonte não encontrada." });
  if (source.moduleId !== moduleId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A fonte não pertence a este módulo." });
  }
}

async function checkStudiedSource(db: Db, studiedSourceId: string | null | undefined, moduleId: string) {
  if (!studiedSourceId) return;
  const [source] = await db
    .select({ moduleId: studiedSource.moduleId })
    .from(studiedSource)
    .where(eq(studiedSource.id, studiedSourceId));
  assertSourceInModule(source, moduleId);
}

export const notesRouter = router({
  /** Notes by title, newest first; used by the command palette. */
  search: publicProcedure
    .input(z.object({ query: z.string().trim().max(200).default(""), limit: z.number().int().min(1).max(50).default(8) }))
    .query(({ ctx, input }) =>
      ctx.db
        .select({ id: note.id, title: note.title, type: note.type, createdAt: note.createdAt, module: moduleRef })
        .from(note)
        .innerJoin(studyModule, eq(studyModule.id, note.moduleId))
        .where(input.query ? ilike(note.title, `%${input.query.replace(/[%_\\]/g, "\\$&")}%`) : undefined)
        .orderBy(desc(note.createdAt))
        .limit(input.limit),
    ),

  listByModule: publicProcedure
    .input(z.object({ moduleId: z.uuid(), type: noteTypeSchema.optional() }))
    .query(({ ctx, input }) =>
      ctx.db
        .select(noteColumns)
        .from(note)
        .where(and(eq(note.moduleId, input.moduleId), input.type ? eq(note.type, input.type) : undefined))
        .orderBy(desc(note.createdAt)),
    ),

  byId: publicProcedure.input(z.object({ id: z.uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .select({ ...noteColumns, module: moduleRef })
      .from(note)
      .innerJoin(studyModule, eq(studyModule.id, note.moduleId))
      .where(eq(note.id, input.id));
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Nota não encontrada." });
    return row;
  }),

  create: publicProcedure
    .input(createNoteInput)
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      const [module] = await ctx.db
        .select({ id: studyModule.id })
        .from(studyModule)
        .where(eq(studyModule.id, input.moduleId));
      if (!module) throw new TRPCError({ code: "NOT_FOUND", message: "Módulo não encontrado." });
      await checkStudiedSource(ctx.db, input.studiedSourceId, module.id);

      let sessionId = input.sessionId ?? null;
      if (sessionId) {
        const [session] = await ctx.db
          .select({ id: studySession.id })
          .from(studySession)
          .where(eq(studySession.id, sessionId));
        if (!session) throw new TRPCError({ code: "NOT_FOUND", message: "Sessão não encontrada." });
      } else if (input.type === "summary") {
        // Spec 6.1: link to the latest session of this module still waiting for a summary.
        const sessions = await listSessions(ctx.db, { moduleId: module.id, limit: 200 });
        const notes = await loadSummaryNotes(ctx.db, [module.id]);
        sessionId = findSessionToLink(sessions, notes, module.id, now)?.id ?? null;
      }

      return ctx.db.transaction(async (tx) => {
        const [created] = await tx
          .insert(note)
          .values({
            moduleId: module.id,
            sessionId,
            type: input.type,
            title: input.title,
            body: input.body,
            recallPrompt: input.recallPrompt,
            evidenceGrade: input.evidenceGrade,
            sourceUrl: input.sourceUrl,
            studiedSourceId: input.studiedSourceId,
            source: "app",
            createdAt: now,
            updatedAt: now,
          })
          .returning(noteColumns);
        await tx.insert(reviewSchedule).values({ noteId: created!.id, ...initialSchedule(now) });
        return created!;
      });
    }),

  update: publicProcedure
    .input(updateNoteInput)
    .mutation(async ({ ctx, input }) => {
      const { id, ...fields } = input;
      if (fields.studiedSourceId) {
        const [current] = await ctx.db.select({ moduleId: note.moduleId }).from(note).where(eq(note.id, id));
        if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Nota não encontrada." });
        await checkStudiedSource(ctx.db, fields.studiedSourceId, current.moduleId);
      }
      // Editing never touches the review schedule.
      const [updated] = await ctx.db
        .update(note)
        .set({ ...fields, updatedAt: sql`now()` })
        .where(eq(note.id, id))
        .returning(noteColumns);
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Nota não encontrada." });
      return updated;
    }),

  delete: publicProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    // review_schedule and review_log go with the note (ON DELETE CASCADE).
    const [deleted] = await ctx.db
      .delete(note)
      .where(eq(note.id, input.id))
      .returning({ id: note.id, moduleId: note.moduleId });
    if (!deleted) throw new TRPCError({ code: "NOT_FOUND", message: "Nota não encontrada." });
    return deleted;
  }),
});
