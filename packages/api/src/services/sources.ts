import { studiedSource } from "@estudos-ia/db/schema/index";
import { inArray } from "drizzle-orm";

import { moduleScore, type ModuleScore } from "../rules/source-score";
import type { Db } from "./shared";

/** Module scores keyed by module id; modules without sources get no entry. */
export async function loadModuleScores(db: Db, moduleIds?: readonly string[]): Promise<Map<string, ModuleScore>> {
  if (moduleIds && moduleIds.length === 0) return new Map();
  const rows = await db
    .select({
      moduleId: studiedSource.moduleId,
      title: studiedSource.title,
      sourceUrl: studiedSource.sourceUrl,
      studiedOn: studiedSource.studiedOn,
      createdAt: studiedSource.createdAt,
      score: studiedSource.score,
    })
    .from(studiedSource)
    .where(moduleIds ? inArray(studiedSource.moduleId, [...moduleIds]) : undefined);

  const byModule = new Map<string, typeof rows>();
  for (const row of rows) byModule.set(row.moduleId, [...(byModule.get(row.moduleId) ?? []), row]);
  return new Map([...byModule].map(([moduleId, entries]) => [moduleId, moduleScore(entries)]));
}

/** The `score` field of the module procedures: average (1 decimal) or null, and the source count. */
export function scoreField(score: ModuleScore | undefined): { average: number | null; sources: number } {
  return { average: score?.average ?? null, sources: score?.sources ?? 0 };
}
