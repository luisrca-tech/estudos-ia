import { studiedSource, studyModule, studySession } from "@estudos-ia/db/schema/index";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { publicProcedure, router } from "../index";
import { today } from "../rules/time";
import type { Db } from "../services/shared";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null));

const editableFields = {
  title: z.string().trim().min(1).max(300),
  sourceUrl: z
    .union([z.url({ protocol: /^https?$/ }), z.literal("")])
    .nullish()
    .transform((value) => (value ? value : null)),
  // Defaults to today in APP_TZ when left out.
  studiedOn: z.iso.date().optional(),
  score: z.number().int().min(0).max(10),
  rationale: optionalText(500),
  sessionId: z.uuid().nullish().transform((value) => value ?? null),
};

const sourceColumns = {
  id: studiedSource.id,
  moduleId: studiedSource.moduleId,
  sessionId: studiedSource.sessionId,
  title: studiedSource.title,
  sourceUrl: studiedSource.sourceUrl,
  studiedOn: studiedSource.studiedOn,
  score: studiedSource.score,
  rationale: studiedSource.rationale,
  createdAt: studiedSource.createdAt,
  updatedAt: studiedSource.updatedAt,
};

async function requireModule(db: Db, moduleId: string) {
  const [module] = await db.select({ id: studyModule.id }).from(studyModule).where(eq(studyModule.id, moduleId));
  if (!module) throw new TRPCError({ code: "NOT_FOUND", message: "Módulo não encontrado." });
}

async function requireSource(db: Db, id: string) {
  const [source] = await db.select({ id: studiedSource.id, moduleId: studiedSource.moduleId }).from(studiedSource).where(eq(studiedSource.id, id));
  if (!source) throw new TRPCError({ code: "NOT_FOUND", message: "Fonte não encontrada." });
  return source;
}

/** A linked session must exist and belong to the same module. */
async function checkSession(db: Db, sessionId: string | null, moduleId: string) {
  if (!sessionId) return;
  const [session] = await db
    .select({ id: studySession.id })
    .from(studySession)
    .where(and(eq(studySession.id, sessionId), eq(studySession.moduleId, moduleId)));
  if (!session) throw new TRPCError({ code: "BAD_REQUEST", message: "A sessão precisa ser deste módulo." });
}

export const sourcesRouter = router({
  listByModule: publicProcedure.input(z.object({ moduleId: z.uuid() })).query(({ ctx, input }) =>
    ctx.db
      .select(sourceColumns)
      .from(studiedSource)
      .where(eq(studiedSource.moduleId, input.moduleId))
      .orderBy(desc(studiedSource.studiedOn), desc(studiedSource.createdAt)),
  ),

  create: publicProcedure
    .input(z.object({ moduleId: z.uuid(), ...editableFields }))
    .mutation(async ({ ctx, input }) => {
      await requireModule(ctx.db, input.moduleId);
      await checkSession(ctx.db, input.sessionId, input.moduleId);
      const [created] = await ctx.db
        .insert(studiedSource)
        .values({ ...input, studiedOn: input.studiedOn ?? today(new Date()) })
        .returning(sourceColumns);
      return created!;
    }),

  update: publicProcedure
    .input(z.object({ id: z.uuid(), ...editableFields }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...fields } = input;
      const source = await requireSource(ctx.db, id);
      await checkSession(ctx.db, fields.sessionId, source.moduleId);
      const [updated] = await ctx.db
        .update(studiedSource)
        .set({ ...fields, studiedOn: fields.studiedOn ?? today(new Date()), updatedAt: sql`now()` })
        .where(eq(studiedSource.id, id))
        .returning(sourceColumns);
      return updated!;
    }),

  delete: publicProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
    const source = await requireSource(ctx.db, input.id);
    await ctx.db.delete(studiedSource).where(eq(studiedSource.id, input.id));
    return { id: source.id, moduleId: source.moduleId };
  }),
});
