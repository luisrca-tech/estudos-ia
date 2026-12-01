/** Labels for the module score from studied sources (pt-BR UI copy). */

import { today } from "@estudos-ia/api/rules/time";

type Score = { average: number | null; sources: number } | undefined;

const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "6,0 · 1 fonte", "6,5 · 2 fontes", or null when the module has no scored source. */
export function formatModuleScore(score: Score): string | null {
  if (!score || score.average === null || score.sources === 0) return null;
  return `${decimal.format(score.average)} · ${score.sources} ${score.sources === 1 ? "fonte" : "fontes"}`;
}

/** The score field only takes whole numbers from 0 to 10. */
export function parseScoreInput(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const score = Number(trimmed);
  return score <= 10 ? score : null;
}

/** Default study day of a new source: today in APP_TZ ("YYYY-MM-DD"). */
export function defaultStudyDay(now: Date): string {
  return today(now);
}
