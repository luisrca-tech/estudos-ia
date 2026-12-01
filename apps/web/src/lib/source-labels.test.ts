import { describe, expect, it } from "vitest";

import { defaultStudyDay, formatModuleScore, parseScoreInput } from "./source-labels";

describe("formatModuleScore", () => {
  it("formats the average with a comma and the source count", () => {
    expect(formatModuleScore({ average: 6, sources: 1 })).toBe("6,0 · 1 fonte");
    expect(formatModuleScore({ average: 6.5, sources: 2 })).toBe("6,5 · 2 fontes");
    expect(formatModuleScore({ average: 10, sources: 3 })).toBe("10,0 · 3 fontes");
    expect(formatModuleScore({ average: 0, sources: 1 })).toBe("0,0 · 1 fonte");
  });

  it("returns null without sources", () => {
    expect(formatModuleScore({ average: null, sources: 0 })).toBeNull();
    expect(formatModuleScore(undefined)).toBeNull();
  });
});

describe("parseScoreInput", () => {
  it("accepts integers from 0 to 10", () => {
    expect(parseScoreInput("0")).toBe(0);
    expect(parseScoreInput("7")).toBe(7);
    expect(parseScoreInput(" 10 ")).toBe(10);
  });

  it("rejects decimals, out of range values and text", () => {
    for (const value of ["", "11", "-1", "6.5", "6,5", "abc", "1e1", "07a"]) {
      expect(parseScoreInput(value)).toBeNull();
    }
  });
});

describe("defaultStudyDay", () => {
  it("uses the calendar day in São Paulo, not in UTC", () => {
    expect(defaultStudyDay(new Date("2026-12-02T01:30:00Z"))).toBe("2026-12-01");
    expect(defaultStudyDay(new Date("2026-12-01T12:00:00-03:00"))).toBe("2026-12-01");
  });
});
