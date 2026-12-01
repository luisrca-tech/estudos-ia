/**
 * Groups a module's notes by the studied source they came from. Pure: no
 * database, no clock. Rows of the same source (same sourceKey) form one group
 * whose header comes from the latest row, like moduleScore.
 */
import { sourceKey } from "./source-score";

export const NOTE_TYPE_ORDER = [
  "summary",
  "decision",
  "question",
  "evidence",
] as const;
export type NoteTypeValue = (typeof NOTE_TYPE_ORDER)[number];

export type GroupNote = {
  id: string;
  type: NoteTypeValue;
  createdAt: Date | string;
  sourceUrl: string | null;
  studiedSourceId: string | null;
};

export type GroupSource = {
  id: string;
  title: string;
  sourceUrl: string | null;
  score: number;
  /** Calendar day of the study, "YYYY-MM-DD". */
  studiedOn: string;
  createdAt: Date | string;
};

export type NoteGroup<N extends GroupNote> = {
  /** sourceKey of the group, or null for "Sem fonte". */
  key: string | null;
  /** Latest row of the source; null for "Sem fonte". */
  sourceId: string | null;
  title: string | null;
  score: number | null;
  latestStudiedOn: string | null;
  notes: N[];
};

export type GroupedNotes<N extends GroupNote> = {
  groups: NoteGroup<N>[];
  /** Notes per type over every note of the module, whatever the filter. */
  counts: Record<NoteTypeValue, number>;
  total: number;
};

function isNewer(a: GroupSource, b: GroupSource): boolean {
  if (a.studiedOn !== b.studiedOn) return a.studiedOn > b.studiedOn;
  return new Date(a.createdAt).getTime() > new Date(b.createdAt).getTime();
}

function latestByKey<S extends GroupSource>(
  sources: readonly S[],
): Map<string, S> {
  const latest = new Map<string, S>();
  for (const source of sources) {
    const key = sourceKey(source);
    const current = latest.get(key);
    if (!current || isNewer(source, current)) latest.set(key, source);
  }
  return latest;
}

/** One row per source (its latest), newest study first. */
export function latestSourcePerKey<S extends GroupSource>(
  sources: readonly S[],
): S[] {
  return [...latestByKey(sources).values()].sort((a, b) =>
    isNewer(a, b) ? -1 : isNewer(b, a) ? 1 : 0,
  );
}

function compareNotes(a: GroupNote, b: GroupNote): number {
  const byType =
    NOTE_TYPE_ORDER.indexOf(a.type) - NOTE_TYPE_ORDER.indexOf(b.type);
  if (byType !== 0) return byType;
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

export function groupNotesBySource<N extends GroupNote>(
  notes: readonly N[],
  sources: readonly GroupSource[],
  selectedTypes: ReadonlySet<NoteTypeValue> = new Set(),
): GroupedNotes<N> {
  const latest = latestByKey(sources);
  const keyById = new Map(
    sources.map((source) => [source.id, sourceKey(source)]),
  );

  const counts = Object.fromEntries(
    NOTE_TYPE_ORDER.map((type) => [type, 0]),
  ) as Record<NoteTypeValue, number>;
  const byKey = new Map<string | null, N[]>();
  for (const note of notes) {
    counts[note.type] += 1;
    if (selectedTypes.size > 0 && !selectedTypes.has(note.type)) continue;

    let key = note.studiedSourceId
      ? (keyById.get(note.studiedSourceId) ?? null)
      : null;
    // Read-only fallback for notes written before the link existed (or whose source is gone).
    if (key === null && note.sourceUrl?.trim()) {
      const urlKey = sourceKey({ title: "", sourceUrl: note.sourceUrl });
      if (latest.has(urlKey)) key = urlKey;
    }
    byKey.set(key, [...(byKey.get(key) ?? []), note]);
  }

  const groups: NoteGroup<N>[] = [];
  for (const source of latestSourcePerKey(sources)) {
    const key = sourceKey(source);
    const grouped = byKey.get(key);
    if (!grouped) continue;
    groups.push({
      key,
      sourceId: source.id,
      title: source.title,
      score: source.score,
      latestStudiedOn: source.studiedOn,
      notes: grouped.sort(compareNotes),
    });
  }
  const unlinked = byKey.get(null);
  if (unlinked) {
    groups.push({
      key: null,
      sourceId: null,
      title: null,
      score: null,
      latestStudiedOn: null,
      notes: unlinked.sort(compareNotes),
    });
  }

  return { groups, counts, total: notes.length };
}
