import { describe, expect, it } from "vitest";
import { analyzeErrorState } from "@/app/analizar/analyzeError";

describe("analyzeErrorState", () => {
  it("uses the server message and offers manual entry on extraction failure", () => {
    expect(analyzeErrorState(422, { error: "EXTRACTION_FAILED", message: "No pudimos leer tu CV." }))
      .toEqual({ message: "No pudimos leer tu CV.", offerManual: true });
  });
  it("handles a platform 413 without JSON", () => {
    const s = analyzeErrorState(413, null);
    expect(s.message).toContain("4 MB");
    expect(s.offerManual).toBe(false);
  });
  it("offers manual entry on a timeout or any 5xx without JSON", () => {
    expect(analyzeErrorState(504, null).offerManual).toBe(true);
    expect(analyzeErrorState(500, null).offerManual).toBe(true);
  });
  it("does not offer manual entry for a wrong file type", () => {
    expect(analyzeErrorState(415, { error: "UNSUPPORTED_TYPE", message: "Solo PDF" }).offerManual).toBe(false);
  });
});
