import { describe, expect, it } from "vitest";

import { noteGroupHeading, selectedSourceOption, sourceOptions } from "./note-groups";

const rows = [
  { id: "a1", title: "Intro to LLMs", sourceUrl: "https://example.com/talk", score: 6, studiedOn: "2026-11-20", createdAt: "2026-11-20T10:00:00Z" },
  { id: "a2", title: "Intro (again)", sourceUrl: "https://example.com/talk/", score: 8, studiedOn: "2026-11-28", createdAt: "2026-11-28T10:00:00Z" },
  { id: "b1", title: "Other", sourceUrl: null, score: 5, studiedOn: "2026-11-25", createdAt: "2026-11-25T10:00:00Z" },
];

describe("sourceOptions", () => {
  it("lists one option per source, the latest row, newest first", () => {
    expect(sourceOptions(rows)).toEqual([
      { id: "a2", title: "Intro (again)", sourceUrl: "https://example.com/talk/" },
      { id: "b1", title: "Other", sourceUrl: null },
    ]);
  });
});

describe("selectedSourceOption", () => {
  it("maps a link to an older row onto the option of its source", () => {
    expect(selectedSourceOption("a1", rows)).toBe("a2");
    expect(selectedSourceOption("b1", rows)).toBe("b1");
  });

  it("returns an empty value for no link or an unknown row", () => {
    expect(selectedSourceOption(null, rows)).toBe("");
    expect(selectedSourceOption("gone", rows)).toBe("");
  });
});

describe("noteGroupHeading", () => {
  it("shows title, whole score out of 10 and the note count", () => {
    expect(noteGroupHeading({ title: "Intro", score: 7, notes: [{}, {}, {}] })).toBe("Intro · 7/10 · 3 notas");
    expect(noteGroupHeading({ title: "Intro", score: 0, notes: [{}] })).toBe("Intro · 0/10 · 1 nota");
  });

  it("names the group without a source", () => {
    expect(noteGroupHeading({ title: null, score: null, notes: [{}, {}] })).toBe("Sem fonte · 2 notas");
  });
});
