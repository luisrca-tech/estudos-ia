import { describe, expect, it } from "vitest";

import { createSourceInput, updateSourceInput } from "./sources";

const ID = "6f1c1f0e-1d2b-4c3a-9e8f-0a1b2c3d4e5f";
const fullUpdate = {
  id: ID,
  title: "Intro to LLMs",
  sourceUrl: "https://example.com/talk",
  studiedOn: "2026-11-20",
  score: 7,
  rationale: "Good summary",
  sessionId: null,
};

describe("updateSourceInput (update replaces the whole record)", () => {
  it("accepts the full payload and keeps the given study day", () => {
    const parsed = updateSourceInput.parse(fullUpdate);
    expect(parsed.studiedOn).toBe("2026-11-20");
    expect(parsed.sessionId).toBeNull();
  });

  it("rejects an update without studiedOn", () => {
    const { studiedOn: _omit, ...withoutDay } = fullUpdate;
    expect(updateSourceInput.safeParse(withoutDay).success).toBe(false);
  });

  it("rejects an update without the sourceUrl, rationale or sessionId keys", () => {
    for (const key of ["sourceUrl", "rationale", "sessionId"] as const) {
      const { [key]: _omit, ...partial } = fullUpdate;
      expect(updateSourceInput.safeParse(partial).success, key).toBe(false);
    }
  });

  it("clears optional fields with null or an empty string", () => {
    const parsed = updateSourceInput.parse({ ...fullUpdate, sourceUrl: "", rationale: "  ", sessionId: null });
    expect(parsed).toMatchObject({ sourceUrl: null, rationale: null, sessionId: null });
    expect(updateSourceInput.parse({ ...fullUpdate, sourceUrl: null, rationale: null }).sourceUrl).toBeNull();
  });
});

describe("createSourceInput", () => {
  it("keeps studiedOn and the optional fields optional", () => {
    const parsed = createSourceInput.parse({ moduleId: ID, title: "Notes", score: 5 });
    expect(parsed.studiedOn).toBeUndefined();
    expect(parsed).toMatchObject({ sourceUrl: null, rationale: null, sessionId: null });
  });
});
