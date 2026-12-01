/** Module notes grouped by studied source (pt-BR UI copy). */

import { groupNotesBySource, latestSourcePerKey, NOTE_TYPE_ORDER, type GroupSource } from "@estudos-ia/api/rules/note-groups";
import { sourceKey } from "@estudos-ia/api/rules/source-score";

export { groupNotesBySource, NOTE_TYPE_ORDER };

/** Type tag colors, from the existing tone tokens. */
export const NOTE_TYPE_TAG = {
  summary: "bg-accent-soft text-accent",
  decision: "bg-success-soft text-success",
  question: "bg-warning-soft text-warning",
  evidence: "bg-highlight text-highlight-ink",
} as const;

/** One select option per source: its latest row. */
export function sourceOptions(sources: readonly GroupSource[]) {
  return latestSourcePerKey(sources).map(({ id, title, sourceUrl }) => ({ id, title, sourceUrl }));
}

/** The option that represents a linked row ("" when there is no link or the row is unknown). */
export function selectedSourceOption(studiedSourceId: string | null, sources: readonly GroupSource[]): string {
  const linked = sources.find((source) => source.id === studiedSourceId);
  if (!linked) return "";
  const key = sourceKey(linked);
  return latestSourcePerKey(sources).find((source) => sourceKey(source) === key)?.id ?? "";
}

/** "Título · 7/10 · 3 notas", or "Sem fonte · 1 nota". */
export function noteGroupHeading(group: { title: string | null; score: number | null; notes: readonly unknown[] }): string {
  const count = `${group.notes.length} ${group.notes.length === 1 ? "nota" : "notas"}`;
  if (group.title === null) return `Sem fonte · ${count}`;
  return `${group.title} · ${Math.round(group.score ?? 0)}/10 · ${count}`;
}
