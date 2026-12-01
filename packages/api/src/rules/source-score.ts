/**
 * Module score from studied sources: the average of the latest score of
 * each source, rounded to one decimal. Pure: no database, no clock.
 * The score is informational only and never changes the mastery level.
 */

export type ScoredSource = {
  title: string;
  sourceUrl: string | null;
  /** Calendar day of the study, "YYYY-MM-DD". */
  studiedOn: string;
  createdAt: Date | string;
  score: number;
};

export type ModuleScore = {
  average: number | null;
  sources: number;
  /** Most recent study day among the counted sources. */
  latestAt: string | null;
};

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  try {
    const url = new URL(trimmed);
    for (const name of [...url.searchParams.keys()]) {
      if (name.toLowerCase().startsWith("utm_")) url.searchParams.delete(name);
    }
    const query = url.searchParams.toString();
    const path = url.pathname.replace(/\/+$/, "");
    // URL already lowercases scheme and host; path, query and hash keep their case.
    return `${url.protocol}//${url.host}${path}${query ? `?${query}` : ""}${url.hash}`;
  } catch {
    return trimmed.replace(/\/+$/, "");
  }
}

/** Identity of a source: its normalized URL, or its title when there is no URL. */
export function sourceKey(source: Pick<ScoredSource, "title" | "sourceUrl">): string {
  if (source.sourceUrl?.trim()) return `url:${normalizeUrl(source.sourceUrl)}`;
  return `title:${source.title.trim().replace(/\s+/g, " ").toLowerCase()}`;
}

function isNewer(a: ScoredSource, b: ScoredSource): boolean {
  if (a.studiedOn !== b.studiedOn) return a.studiedOn > b.studiedOn;
  return new Date(a.createdAt).getTime() > new Date(b.createdAt).getTime();
}

export function moduleScore(entries: readonly ScoredSource[]): ModuleScore {
  const latest = new Map<string, ScoredSource>();
  for (const entry of entries) {
    const key = sourceKey(entry);
    const current = latest.get(key);
    if (!current || isNewer(entry, current)) latest.set(key, entry);
  }

  const counted = [...latest.values()];
  if (counted.length === 0) return { average: null, sources: 0, latestAt: null };

  const sum = counted.reduce((total, entry) => total + entry.score, 0);
  // Round from the integer sum to avoid floating point drift (25 / 4 -> 6.3).
  const average = Math.round((sum * 10) / counted.length) / 10;
  const latestAt = counted.reduce((max, entry) => (entry.studiedOn > max ? entry.studiedOn : max), counted[0]!.studiedOn);
  return { average, sources: counted.length, latestAt };
}
