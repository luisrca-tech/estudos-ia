import { TRPCError } from "@trpc/server";
import { describe, expect, it } from "vitest";

import { assertSourceInModule, createNoteInput, updateNoteInput } from "./notes";

const ID = "6f1c1f0e-1d2b-4c3a-9e8f-0a1b2c3d4e5f";
const MODULE = "0b7e2d6a-3c1f-4e8a-9d2b-5f6a7b8c9d0e";
const OTHER_MODULE = "1c8f3e7b-4d2a-4f9b-8e3c-6a7b8c9d0e1f";
const baseCreate = { moduleId: MODULE, type: "summary", title: "Attention", body: "Body" };

describe("createNoteInput studiedSourceId", () => {
  it("accepts a uuid, null or no key, and normalizes missing to null", () => {
    expect(createNoteInput.parse({ ...baseCreate, studiedSourceId: ID }).studiedSourceId).toBe(ID);
    expect(createNoteInput.parse({ ...baseCreate, studiedSourceId: null }).studiedSourceId).toBeNull();
    expect(createNoteInput.parse(baseCreate).studiedSourceId).toBeNull();
  });

  it("rejects a non-uuid", () => {
    expect(createNoteInput.safeParse({ ...baseCreate, studiedSourceId: "abc" }).success).toBe(false);
  });
});

describe("updateNoteInput studiedSourceId (PATCH)", () => {
  it("keeps an omitted key undefined so the link is not touched", () => {
    const parsed = updateNoteInput.parse({ id: ID, title: "New title" });
    expect("studiedSourceId" in parsed).toBe(false);
  });

  it("accepts null to unlink and a uuid to link", () => {
    expect(updateNoteInput.parse({ id: ID, studiedSourceId: null }).studiedSourceId).toBeNull();
    expect(updateNoteInput.parse({ id: ID, studiedSourceId: ID }).studiedSourceId).toBe(ID);
    expect(updateNoteInput.safeParse({ id: ID, studiedSourceId: "abc" }).success).toBe(false);
  });
});

describe("assertSourceInModule", () => {
  const codeOf = (fn: () => void) => {
    try {
      fn();
    } catch (error) {
      return error instanceof TRPCError ? error.code : "other";
    }
    return null;
  };

  it("passes for a source of the same module", () => {
    expect(codeOf(() => assertSourceInModule({ moduleId: MODULE }, MODULE))).toBeNull();
  });

  it("rejects a source of another module with BAD_REQUEST", () => {
    expect(codeOf(() => assertSourceInModule({ moduleId: OTHER_MODULE }, MODULE))).toBe("BAD_REQUEST");
  });

  it("rejects a missing source with NOT_FOUND", () => {
    expect(codeOf(() => assertSourceInModule(undefined, MODULE))).toBe("NOT_FOUND");
  });
});
