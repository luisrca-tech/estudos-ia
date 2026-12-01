"use client";

import { Button } from "@estudos-ia/ui/components/button";
import { ConfirmDialog } from "@estudos-ia/ui/components/confirm-dialog";
import { ErrorState } from "@estudos-ia/ui/components/error-state";
import { controlClassName } from "@estudos-ia/ui/components/input";
import { SkeletonLines } from "@estudos-ia/ui/components/skeleton";
import { cn } from "@estudos-ia/ui/lib/utils";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { formatDayMonth, formatLastSession } from "@/lib/format";
import { DB_HINT } from "@/lib/labels";
import { defaultStudyDay, formatModuleScore, parseScoreInput } from "@/lib/source-labels";
import { useRefreshAll } from "@/lib/use-refresh";
import { useTRPC, type RouterOutputs } from "@/utils/trpc";

type Source = RouterOutputs["sources"]["listByModule"][number];
type Score = { average: number | null; sources: number };

const RATIONALE_MAX = 500;
const SESSION_WINDOW_DAYS = 30;

type FormState = {
  title: string;
  sourceUrl: string;
  studiedOn: string;
  score: string;
  rationale: string;
  sessionId: string;
};

const emptyForm = (): FormState => ({
  title: "",
  sourceUrl: "",
  studiedOn: defaultStudyDay(new Date()),
  score: "",
  rationale: "",
  sessionId: "",
});

const formFrom = (source: Source): FormState => ({
  title: source.title,
  sourceUrl: source.sourceUrl ?? "",
  studiedOn: source.studiedOn,
  score: String(source.score),
  rationale: source.rationale ?? "",
  sessionId: source.sessionId ?? "",
});

function isHttpUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function SourceForm({
  moduleId,
  editing,
  onDone,
}: {
  moduleId: string;
  /** The source being edited; absent when registering a new one. */
  editing?: Source;
  onDone: () => void;
}) {
  const trpc = useTRPC();
  const refreshAll = useRefreshAll();
  const id = useId();
  const [form, setForm] = useState<FormState>(() => (editing ? formFrom(editing) : emptyForm()));
  const [submitted, setSubmitted] = useState(false);

  // Only completed sessions of this module from the last 30 days can be linked.
  const sessions = useQuery(trpc.sessions.list.queryOptions({ moduleId, limit: 50 }));
  const cutoff = Date.now() - SESSION_WINDOW_DAYS * 86_400_000;
  const now = new Date();
  const sessionOptions = (sessions.data ?? []).filter(
    (session) => session.status === "completed" && (new Date(session.startedAt).getTime() >= cutoff || session.id === form.sessionId),
  );

  const done = (message: string) => {
    toast.success(message);
    onDone();
    return refreshAll();
  };
  const create = useMutation(
    trpc.sources.create.mutationOptions({
      onSuccess: () => done("Fonte registrada"),
      onError: (error) => toast.error("A fonte não foi salva", { description: error.message }),
    }),
  );
  const update = useMutation(
    trpc.sources.update.mutationOptions({
      onSuccess: () => done("Fonte atualizada"),
      onError: (error) => toast.error("A fonte não foi atualizada", { description: error.message }),
    }),
  );

  const score = parseScoreInput(form.score);
  const errors = {
    title: form.title.trim() ? undefined : "Dê um título à fonte.",
    sourceUrl: !form.sourceUrl.trim() || isHttpUrl(form.sourceUrl.trim()) ? undefined : "Use um endereço completo, começando com http:// ou https://.",
    studiedOn: /^\d{4}-\d{2}-\d{2}$/.test(form.studiedOn) ? undefined : "Escolha a data do estudo.",
    score: score === null ? "Use um número inteiro de 0 a 10." : undefined,
  };
  const show = (field: keyof typeof errors) => (submitted ? errors[field] : undefined);
  const saving = create.isPending || update.isPending;
  const set = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean) || score === null || saving) return;
    const fields = {
      title: form.title.trim(),
      sourceUrl: form.sourceUrl.trim() || null,
      studiedOn: form.studiedOn,
      score,
      rationale: form.rationale.trim() || null,
      sessionId: form.sessionId || null,
    };
    if (editing) update.mutate({ id: editing.id, ...fields });
    else create.mutate({ moduleId, ...fields });
  };

  const field = (name: string) => `${id}-${name}`;
  const errorText = (name: keyof typeof errors) =>
    show(name) ? (
      <p id={`${field(name)}-error`} role="alert" className="text-sm font-medium text-danger">
        {show(name)}
      </p>
    ) : null;
  const describedBy = (name: keyof typeof errors, hint?: string) =>
    [show(name) ? `${field(name)}-error` : null, hint].filter(Boolean).join(" ") || undefined;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3.5 border-t border-line pt-3.5" aria-label={editing ? "Editar fonte" : "Registrar fonte"}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={field("title")} className="text-sm font-medium">
          Título
        </label>
        <input
          id={field("title")}
          value={form.title}
          maxLength={300}
          onChange={set("title")}
          aria-invalid={Boolean(show("title")) || undefined}
          aria-describedby={describedBy("title")}
          className={cn(controlClassName, "h-10")}
        />
        {errorText("title")}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={field("sourceUrl")} className="text-sm font-medium">
          URL <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        <input
          id={field("sourceUrl")}
          type="url"
          inputMode="url"
          placeholder="https://"
          value={form.sourceUrl}
          onChange={set("sourceUrl")}
          aria-invalid={Boolean(show("sourceUrl")) || undefined}
          aria-describedby={describedBy("sourceUrl")}
          className={cn(controlClassName, "h-10")}
        />
        {errorText("sourceUrl")}
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex min-w-0 flex-[1_1_9rem] flex-col gap-1.5">
          <label htmlFor={field("studiedOn")} className="text-sm font-medium">
            Data do estudo
          </label>
          <input
            id={field("studiedOn")}
            type="date"
            value={form.studiedOn}
            onChange={set("studiedOn")}
            aria-invalid={Boolean(show("studiedOn")) || undefined}
            aria-describedby={describedBy("studiedOn")}
            className={cn(controlClassName, "h-10")}
          />
          {errorText("studiedOn")}
        </div>
        <div className="flex min-w-0 flex-[1_1_7rem] flex-col gap-1.5">
          <label htmlFor={field("score")} className="text-sm font-medium">
            Nota (0 a 10)
          </label>
          <input
            id={field("score")}
            type="number"
            inputMode="numeric"
            min={0}
            max={10}
            step={1}
            value={form.score}
            onChange={set("score")}
            aria-invalid={Boolean(show("score")) || undefined}
            aria-describedby={describedBy("score", `${field("score")}-hint`)}
            className={cn(controlClassName, "h-10 font-mono")}
          />
          <span id={`${field("score")}-hint`} className="text-xs text-muted-foreground">
            Do resumo de memória, antes das correções.
          </span>
          {errorText("score")}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={field("rationale")} className="flex justify-between gap-2 text-sm font-medium">
          <span>
            Justificativa <span className="font-normal text-muted-foreground">(opcional)</span>
          </span>
          <span className="font-mono text-xs font-normal text-muted-foreground">
            {form.rationale.length}/{RATIONALE_MAX}
          </span>
        </label>
        <textarea
          id={field("rationale")}
          rows={3}
          maxLength={RATIONALE_MAX}
          value={form.rationale}
          onChange={set("rationale")}
          className={cn(controlClassName, "resize-y px-3 py-2 text-sm leading-relaxed")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={field("sessionId")} className="text-sm font-medium">
          Sessão <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        <select
          id={field("sessionId")}
          value={form.sessionId}
          onChange={set("sessionId")}
          aria-describedby={`${field("sessionId")}-hint`}
          className={cn(controlClassName, "h-10")}
        >
          <option value="">Nenhuma</option>
          {sessionOptions.map((session) => (
            <option key={session.id} value={session.id}>
              Sessão de {formatLastSession(session.startedAt, now)}
            </option>
          ))}
        </select>
        <span id={`${field("sessionId")}-hint`} className="text-xs text-muted-foreground">
          Sessões concluídas deste módulo nos últimos 30 dias.
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={saving}>
          {editing ? "Salvar alterações" : "Salvar fonte"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function SourceItem({ source, onEdit, onDelete }: { source: Source; onEdit: () => void; onDelete: () => void }) {
  return (
    <li className="flex flex-col gap-1 border-t border-line py-2.5">
      <span className="text-xs text-muted-foreground">
        {formatDayMonth(`${source.studiedOn}T12:00:00-03:00`)} · nota <span className="font-mono text-foreground">{source.score}/10</span>
      </span>
      {source.sourceUrl ? (
        <a href={source.sourceUrl} target="_blank" rel="noreferrer noopener" className="font-serif text-base font-semibold break-words text-foreground">
          {source.title}
        </a>
      ) : (
        <span className="font-serif text-base font-semibold break-words">{source.title}</span>
      )}
      {source.rationale ? <p className="text-sm text-muted-foreground">{source.rationale}</p> : null}
      <div className="flex gap-3">
        <Button variant="link" size="sm" className="min-h-8 px-0" onClick={onEdit} aria-label={`Editar ${source.title}`}>
          Editar
        </Button>
        <Button variant="link" size="sm" className="min-h-8 px-0 text-muted-foreground" onClick={onDelete} aria-label={`Apagar ${source.title}`}>
          Apagar
        </Button>
      </div>
    </li>
  );
}

/** "Fontes estudadas": sources of the module with their 0-10 score. Informational only, never changes the step. */
export function StudiedSources({ moduleId, score }: { moduleId: string; score: Score }) {
  const trpc = useTRPC();
  const refreshAll = useRefreshAll();
  const sources = useQuery(trpc.sources.listByModule.queryOptions({ moduleId }));
  const [mode, setMode] = useState<{ kind: "closed" } | { kind: "new" } | { kind: "edit"; source: Source }>({ kind: "closed" });
  const [deleting, setDeleting] = useState<Source | null>(null);

  const remove = useMutation(
    trpc.sources.delete.mutationOptions({
      onSuccess: () => {
        setDeleting(null);
        toast.success("Fonte apagada");
        return refreshAll();
      },
      onError: (error) => toast.error("A fonte não foi apagada", { description: error.message }),
    }),
  );

  const average = formatModuleScore(score);

  return (
    <section aria-labelledby="fontes" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-col">
          <h2 id="fontes" className="text-sm font-medium text-muted-foreground">
            Fontes estudadas
          </h2>
          <span className={cn("text-sm", average ? "font-mono text-foreground" : "text-muted-foreground")}>
            <span className="sr-only">Nota média: </span>
            {average ?? "sem nota"}
          </span>
        </div>
        {mode.kind === "closed" ? (
          <Button variant="outline" size="sm" onClick={() => setMode({ kind: "new" })}>
            Registrar fonte
          </Button>
        ) : null}
      </div>

      {mode.kind === "new" ? <SourceForm moduleId={moduleId} onDone={() => setMode({ kind: "closed" })} /> : null}

      {sources.isPending ? (
        <SkeletonLines lines={2} />
      ) : sources.isError ? (
        <ErrorState title="O banco local não respondeu." onRetry={() => sources.refetch()}>
          {DB_HINT}
        </ErrorState>
      ) : sources.data.length === 0 ? (
        mode.kind === "new" ? null : (
          <p className="border-t border-line pt-3 text-sm text-muted-foreground">
            Depois de estudar uma fonte com /degrau, registre aqui a nota do resumo de memória.
          </p>
        )
      ) : (
        <ul className="flex flex-col">
          {sources.data.map((source) =>
            mode.kind === "edit" && mode.source.id === source.id ? (
              <li key={source.id}>
                <SourceForm moduleId={moduleId} editing={source} onDone={() => setMode({ kind: "closed" })} />
              </li>
            ) : (
              <SourceItem key={source.id} source={source} onEdit={() => setMode({ kind: "edit", source })} onDelete={() => setDeleting(source)} />
            ),
          )}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? null : setDeleting(null))}
        title="Apagar esta fonte?"
        description="A nota dela sai da média do módulo. Não dá para desfazer."
        confirmLabel="Apagar fonte"
        cancelLabel="Manter fonte"
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate({ id: deleting.id })}
      />
    </section>
  );
}
