import { describe, expect, it } from "vitest";

import { moduleScore, sourceKey, type ScoredSource } from "./source-score";

const entry = (overrides: Partial<ScoredSource> = {}): ScoredSource => ({
  title: "Intro to LLMs",
  sourceUrl: "https://example.com/talk",
  studiedOn: "2026-12-01",
  createdAt: "2026-12-01T10:00:00Z",
  score: 6,
  ...overrides,
});

describe("moduleScore", () => {
  it("returns null with no sources", () => {
    expect(moduleScore([])).toEqual({ average: null, sources: 0, latestAt: null });
  });

  it("uses the score of a single source", () => {
    expect(moduleScore([entry({ score: 6 })])).toEqual({ average: 6, sources: 1, latestAt: "2026-12-01" });
  });

  it("averages two different sources", () => {
    const result = moduleScore([
      entry({ score: 8 }),
      entry({ title: "Other", sourceUrl: "https://example.com/other", score: 5, studiedOn: "2026-11-28" }),
    ]);
    expect(result).toEqual({ average: 6.5, sources: 2, latestAt: "2026-12-01" });
  });

  it("keeps only the latest score of a re-studied source", () => {
    const result = moduleScore([
      entry({ score: 6, studiedOn: "2026-11-20" }),
      entry({ score: 8, studiedOn: "2026-12-01" }),
    ]);
    expect(result).toEqual({ average: 8, sources: 1, latestAt: "2026-12-01" });
  });

  it("breaks a same-day tie with created_at", () => {
    const result = moduleScore([
      entry({ score: 9, createdAt: "2026-12-01T18:00:00Z" }),
      entry({ score: 4, createdAt: "2026-12-01T09:00:00Z" }),
    ]);
    expect(result.average).toBe(9);
  });

  it("treats the same URL with and without a trailing slash as one source", () => {
    const result = moduleScore([
      entry({ sourceUrl: "https://example.com/talk/", score: 4, studiedOn: "2026-11-01" }),
      entry({ sourceUrl: "https://Example.com/talk", score: 7 }),
    ]);
    expect(result).toEqual({ average: 7, sources: 1, latestAt: "2026-12-01" });
  });

  it("lowercases only scheme and host, keeping the path case", () => {
    expect(sourceKey(entry({ sourceUrl: "https://Example.com/Foo" }))).not.toBe(
      sourceKey(entry({ sourceUrl: "https://example.com/foo" })),
    );
    expect(sourceKey(entry({ sourceUrl: "HTTPS://EXAMPLE.COM/Foo/" }))).toBe(sourceKey(entry({ sourceUrl: "https://example.com/Foo" })));
  });

  it("ignores utm_* parameters but keeps the others", () => {
    expect(sourceKey(entry({ sourceUrl: "https://example.com/watch?v=abc&utm_source=x&utm_medium=y" }))).toBe(
      sourceKey(entry({ sourceUrl: "https://example.com/watch?v=abc" })),
    );
    expect(sourceKey(entry({ sourceUrl: "https://example.com/watch?v=abc" }))).not.toBe(
      sourceKey(entry({ sourceUrl: "https://example.com/watch?v=xyz" })),
    );
  });

  it("identifies a source without URL by its title, ignoring case and extra spaces", () => {
    const result = moduleScore([
      entry({ sourceUrl: null, title: "Capítulo 3  do livro", score: 3, studiedOn: "2026-11-10" }),
      entry({ sourceUrl: null, title: " capítulo 3 do LIVRO ", score: 5 }),
      entry({ sourceUrl: "https://example.com/talk", score: 8 }),
    ]);
    expect(result).toEqual({ average: 6.5, sources: 2, latestAt: "2026-12-01" });
  });

  it("rounds the average to one decimal (6.25 -> 6.3)", () => {
    const result = moduleScore(
      [6, 6, 6, 7].map((score, index) => entry({ sourceUrl: `https://example.com/${index}`, score })),
    );
    expect(result.average).toBe(6.3);
    expect(result.sources).toBe(4);
  });

  it("does not depend on input order", () => {
    const items = [
      entry({ score: 8, studiedOn: "2026-12-01" }),
      entry({ score: 6, studiedOn: "2026-11-20" }),
      entry({ sourceUrl: null, title: "Notes", score: 5, studiedOn: "2026-11-25" }),
    ];
    expect(moduleScore(items)).toEqual(moduleScore([...items].reverse()));
  });
});
