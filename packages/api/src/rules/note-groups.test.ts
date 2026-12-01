import { describe, expect, it } from "vitest";

import {
  groupNotesBySource,
  latestSourcePerKey,
  type GroupNote,
  type GroupSource,
} from "./note-groups";

const source = (
  overrides: Partial<GroupSource> & { id: string },
): GroupSource => ({
  title: "Intro to LLMs",
  sourceUrl: "https://example.com/talk",
  score: 6,
  studiedOn: "2026-11-20",
  createdAt: "2026-11-20T10:00:00Z",
  ...overrides,
});

const note = (overrides: Partial<GroupNote> & { id: string }): GroupNote => ({
  type: "summary",
  createdAt: "2026-11-20T12:00:00Z",
  sourceUrl: null,
  studiedSourceId: null,
  ...overrides,
});

const ids = (result: ReturnType<typeof groupNotesBySource>) =>
  result.groups.map((group) => [group.title, group.notes.map((n) => n.id)]);

describe("latestSourcePerKey", () => {
  it("keeps one row per source key, the latest one, newest study first", () => {
    const rows = latestSourcePerKey([
      source({ id: "a1", score: 6, studiedOn: "2026-11-20" }),
      source({
        id: "a2",
        title: "Intro (again)",
        sourceUrl: "https://example.com/talk/",
        score: 8,
        studiedOn: "2026-11-28",
      }),
      source({
        id: "b1",
        title: "Other",
        sourceUrl: "https://example.com/other",
        studiedOn: "2026-11-25",
      }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(["a2", "b1"]);
  });

  it("breaks a same-day tie with created_at", () => {
    const rows = latestSourcePerKey([
      source({ id: "late", createdAt: "2026-11-20T18:00:00Z" }),
      source({ id: "early", createdAt: "2026-11-20T08:00:00Z" }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(["late"]);
  });
});

describe("groupNotesBySource", () => {
  const sources = [
    source({ id: "a1", score: 6, studiedOn: "2026-11-20" }),
    source({
      id: "a2",
      title: "Intro (again)",
      score: 8,
      studiedOn: "2026-11-28",
    }),
    source({
      id: "b1",
      title: "Other",
      sourceUrl: "https://example.com/other",
      score: 5,
      studiedOn: "2026-11-25",
    }),
  ];

  it("links notes by studiedSourceId and merges rows of the same source into one group with the latest score", () => {
    const result = groupNotesBySource(
      [
        note({
          id: "n1",
          studiedSourceId: "a1",
          createdAt: "2026-11-20T12:00:00Z",
        }),
        note({
          id: "n2",
          studiedSourceId: "a2",
          createdAt: "2026-11-28T12:00:00Z",
        }),
        note({ id: "n3", studiedSourceId: "b1" }),
      ],
      sources,
    );
    expect(ids(result)).toEqual([
      ["Intro (again)", ["n2", "n1"]],
      ["Other", ["n3"]],
    ]);
    expect(result.groups[0]).toMatchObject({
      sourceId: "a2",
      score: 8,
      latestStudiedOn: "2026-11-28",
    });
  });

  it("falls back to the note URL when there is no link (trailing slash and utm variants)", () => {
    const result = groupNotesBySource(
      [
        note({ id: "slash", sourceUrl: "https://example.com/talk/" }),
        note({
          id: "utm",
          sourceUrl: "https://example.com/other?utm_source=x",
        }),
      ],
      sources,
    );
    expect(ids(result)).toEqual([
      ["Intro (again)", ["slash"]],
      ["Other", ["utm"]],
    ]);
  });

  it("puts unmatched notes, and dangling links without a URL match, in a final 'Sem fonte' group", () => {
    const result = groupNotesBySource(
      [
        note({ id: "none" }),
        note({ id: "other-url", sourceUrl: "https://elsewhere.com/x" }),
        note({ id: "dangling", studiedSourceId: "gone" }),
        note({
          id: "dangling-url",
          studiedSourceId: "gone",
          sourceUrl: "https://example.com/other",
        }),
        note({ id: "linked", studiedSourceId: "a1" }),
      ],
      sources,
    );
    expect(result.groups.at(-1)).toMatchObject({
      key: null,
      title: null,
      score: null,
      sourceId: null,
    });
    expect(ids(result)).toEqual([
      ["Intro (again)", ["linked"]],
      ["Other", ["dangling-url"]],
      [null, ["none", "other-url", "dangling"]],
    ]);
  });

  it("omits groups without notes", () => {
    const result = groupNotesBySource(
      [note({ id: "n3", studiedSourceId: "b1" })],
      sources,
    );
    expect(result.groups.map((group) => group.title)).toEqual(["Other"]);
    expect(groupNotesBySource([], sources).groups).toEqual([]);
  });

  it("orders notes by type (summary, decision, question, evidence), then newest first", () => {
    const result = groupNotesBySource(
      [
        note({
          id: "evidence",
          type: "evidence",
          studiedSourceId: "a1",
          createdAt: "2026-11-29T00:00:00Z",
        }),
        note({
          id: "question",
          type: "question",
          studiedSourceId: "a1",
          createdAt: "2026-11-29T00:00:00Z",
        }),
        note({
          id: "summary-old",
          type: "summary",
          studiedSourceId: "a1",
          createdAt: "2026-11-20T00:00:00Z",
        }),
        note({
          id: "decision",
          type: "decision",
          studiedSourceId: "a1",
          createdAt: "2026-11-29T00:00:00Z",
        }),
        note({
          id: "summary-new",
          type: "summary",
          studiedSourceId: "a1",
          createdAt: "2026-11-28T00:00:00Z",
        }),
      ],
      sources,
    );
    expect(result.groups[0]!.notes.map((n) => n.id)).toEqual([
      "summary-new",
      "summary-old",
      "decision",
      "question",
      "evidence",
    ]);
  });

  it("filters by type, drops emptied groups and keeps counts over all notes", () => {
    const notes = [
      note({ id: "s1", type: "summary", studiedSourceId: "a1" }),
      note({ id: "s2", type: "summary" }),
      note({ id: "d1", type: "decision", studiedSourceId: "b1" }),
      note({ id: "q1", type: "question", studiedSourceId: "a1" }),
    ];
    const all = groupNotesBySource(notes, sources);
    const filtered = groupNotesBySource(
      notes,
      sources,
      new Set(["decision"] as const),
    );
    expect(ids(filtered)).toEqual([["Other", ["d1"]]]);
    expect(filtered.counts).toEqual({
      summary: 2,
      decision: 1,
      question: 1,
      evidence: 0,
    });
    expect(filtered.counts).toEqual(all.counts);
    expect(filtered.total).toBe(4);
    expect(
      ids(
        groupNotesBySource(
          notes,
          sources,
          new Set(["summary", "question"] as const),
        ),
      ),
    ).toEqual([
      ["Intro (again)", ["s1", "q1"]],
      [null, ["s2"]],
    ]);
  });

  it("treats an empty selection as all types", () => {
    const notes = [note({ id: "s1" }), note({ id: "e1", type: "evidence" })];
    expect(
      groupNotesBySource(notes, sources, new Set()).groups[0]!.notes,
    ).toHaveLength(2);
  });
});
