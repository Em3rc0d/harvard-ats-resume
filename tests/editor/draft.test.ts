// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { clearDraft, loadDraft, saveDraft, DRAFT_KEY } from "@/components/editor/draft";
import { sampleResume } from "@/lib/resume/sample";

beforeEach(() => localStorage.clear());

describe("draft storage", () => {
  it("round-trips a draft", () => {
    saveDraft({ resume: sampleResume, lang: "en", diagnosis: null });
    expect(loadDraft()).toEqual({ resume: sampleResume, lang: "en", diagnosis: null });
  });
  it("loadDraft ignores invalid JSON", () => {
    localStorage.setItem(DRAFT_KEY, "{bad");
    expect(loadDraft()).toBeNull();
  });
  it("ignores a schema-invalid resume", () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ resume: { experience: "nope" }, lang: "es", diagnosis: null }));
    expect(loadDraft()).toBeNull();
  });
  it("returns null when nothing is stored and after clearing", () => {
    expect(loadDraft()).toBeNull();
    saveDraft({ resume: sampleResume, lang: "es", diagnosis: null });
    clearDraft();
    expect(loadDraft()).toBeNull();
  });
  it("uses the v1 key", () => {
    expect(DRAFT_KEY).toBe("cvengine.draft.v1");
  });
});

describe("draft diagnosis validation", () => {
  it("keeps the resume and drops a malformed diagnosis", () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ resume: sampleResume, lang: "es", diagnosis: {} }));
    expect(loadDraft()).toEqual({ resume: sampleResume, lang: "es", diagnosis: null });
  });
  it("keeps a well-formed diagnosis", () => {
    const diagnosis = { score: 70, criteria: [], topIssues: [] };
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ resume: sampleResume, lang: "es", diagnosis }));
    expect(loadDraft()?.diagnosis).toEqual(diagnosis);
  });
});
