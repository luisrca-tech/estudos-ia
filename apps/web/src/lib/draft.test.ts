import { describe, expect, it } from "vitest";

import { draftKey, parseDraft, serializeDraft, type NoteDraft } from "./draft";

const draft: NoteDraft = {
  type: "summary",
  title: "Ferramenta resolve intenção",
  body: "**Afirmação:** x",
  recallPrompt: "",
  evidenceGrade: "",
  sourceUrl: "",
  studiedSourceId: null,
};

describe("draftKey", () => {
  it("uses the note id when editing", () => {
    expect(draftKey({ noteId: "n1", moduleId: "m1" })).toBe("estudos-ia:draft:note:n1");
  });

  it("separates new notes by module and session", () => {
    expect(draftKey({ moduleId: "m1" })).toBe("estudos-ia:draft:new:m1:none");
    expect(draftKey({ moduleId: "m1", sessionId: "s1" })).toBe("estudos-ia:draft:new:m1:s1");
    expect(draftKey({ moduleId: "m2", sessionId: "s1" })).not.toBe(draftKey({ moduleId: "m1", sessionId: "s1" }));
  });
});

describe("serializeDraft / parseDraft", () => {
  it("round-trips the draft and the save time", () => {
    const savedAt = new Date("2026-11-19T13:31:00Z");
    expect(parseDraft(serializeDraft(draft, savedAt))).toEqual({ draft, savedAt });
  });

  it("round-trips a chosen studied source", () => {
    const savedAt = new Date("2026-11-19T13:31:00Z");
    const linked = { ...draft, studiedSourceId: "6f1c1f0e-1d2b-4c3a-9e8f-0a1b2c3d4e5f" };
    expect(parseDraft(serializeDraft(linked, savedAt))).toEqual({ draft: linked, savedAt });
  });

  it("reads a legacy draft without studiedSourceId as no source", () => {
    const { studiedSourceId: _omit, ...legacy } = draft;
    const parsed = parseDraft(JSON.stringify({ v: 1, draft: legacy, savedAt: "2026-11-19T13:31:00Z" }));
    expect(parsed?.draft.studiedSourceId).toBeNull();
  });

  it("reads an invalid studiedSourceId as no source", () => {
    for (const value of [42, {}, true]) {
      const parsed = parseDraft(JSON.stringify({ v: 1, draft: { ...draft, studiedSourceId: value }, savedAt: "2026-11-19T13:31:00Z" }));
      expect(parsed?.draft.studiedSourceId).toBeNull();
    }
  });

  it("rejects broken, foreign or empty content", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("not json")).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 2, draft, savedAt: "2026-11-19T13:31:00Z" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 1, draft: { ...draft, type: "other" }, savedAt: "2026-11-19T13:31:00Z" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 1, draft: { ...draft, body: 3 }, savedAt: "x" }))).toBeNull();
  });
});
