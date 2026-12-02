import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { extractResume, ExtractionFailed } from "@/lib/ai/extract";
import { AIUnavailable, ModelOutputInvalid } from "@/lib/ai/gemini";
import { readUpload } from "@/lib/files/readUpload";
import { sampleResume } from "@/lib/resume/sample";

const upload = await readUpload(new File([readFileSync("tests/fixtures/cv.pdf")], "cv.pdf"));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const answering = (value: unknown, seen: any[] = []) => ({
  generateJson: (async (input: unknown) => { seen.push(input); return value; }) as never,
});
const failing = (error: Error) => ({ generateJson: (async () => { throw error; }) as never });

describe("extractResume", () => {
  it("returns the parsed resume with fresh ids and meta", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const seen: any[] = [];
    const r = await extractResume(upload, answering({ resume: sampleResume, layoutIssues: ["tablas"], spellingIssues: 2 }, seen));
    expect(r.resume.basics.name).toBe(sampleResume.basics.name);
    expect(r.resume.experience[0].id).not.toBe("exp-1");
    expect(r.resume.experience[0].bullets[0].id).not.toBe("b-1");
    expect(r.meta).toEqual({ pageCount: 1, hasSelectableText: true, layoutIssues: ["tablas"], spellingIssues: 2 });
    expect(seen[0].parts.some((p: { inlineData?: { mimeType: string } }) => p.inlineData?.mimeType === "application/pdf")).toBe(true);
  });

  it("throws ExtractionFailed when nothing useful was found", async () => {
    await expect(extractResume(upload, answering({ resume: { basics: { name: "" } }, layoutIssues: [], spellingIssues: 0 })))
      .rejects.toBeInstanceOf(ExtractionFailed);
  });

  it("invalid model JSON → ExtractionFailed", async () => {
    await expect(extractResume(upload, failing(new ModelOutputInvalid("bad json")))).rejects.toBeInstanceOf(ExtractionFailed);
  });

  it("passes AIUnavailable through", async () => {
    await expect(extractResume(upload, failing(new AIUnavailable("down")))).rejects.toBeInstanceOf(AIUnavailable);
  });

  it("drops unknown layout issues", async () => {
    const r = await extractResume(upload, answering({ resume: sampleResume, layoutIssues: ["tablas", "lo que sea"], spellingIssues: 0 }));
    expect(r.meta.layoutIssues).toEqual(["tablas"]);
  });

  it("works end to end in mock mode", async () => {
    process.env.SERVICES_MODE = "mock";
    const r = await extractResume(upload);
    expect(r.resume.experience[0].company).toBe("Banco Andino");
    expect(r.meta.spellingIssues).toBe(1);
  });
});
