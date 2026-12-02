import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { handleAnalyze } from "@/lib/http/analyze";
import { ExtractionFailed } from "@/lib/ai/extract";
import { AIUnavailable } from "@/lib/ai/gemini";
import { createMemoryStores } from "@/lib/store/memory";
import type { UsageStore } from "@/lib/store/types";

let usage: UsageStore;
beforeEach(() => { process.env.SERVICES_MODE = "mock"; usage = createMemoryStores().usage; });

function request(file?: File, ip = "9.9.9.9") {
  const form = new FormData();
  if (file) form.append("file", file);
  return new Request("http://localhost/api/analyze", { method: "POST", body: form, headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });
}
const pdf = () => new File([readFileSync("tests/fixtures/cv.pdf")], "cv.pdf", { type: "application/pdf" });

describe("POST /api/analyze", () => {
  it("returns resume and diagnosis", async () => {
    const res = await handleAnalyze(request(pdf()), { usage });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.diagnosis.score).toBe("number");
    expect(body.resume.experience[0].company).toBe("Banco Andino");
  });
  it("400 without file", async () => {
    const res = await handleAnalyze(request(), { usage });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("NO_FILE");
  });
  it("415 for unsupported files", async () => {
    const res = await handleAnalyze(request(new File([new Uint8Array([1, 2, 3, 4])], "x.png")), { usage });
    expect(res.status).toBe(415);
  });
  it("429 on the 6th analysis from the same ip", async () => {
    for (let i = 0; i < 5; i++) expect((await handleAnalyze(request(pdf()), { usage })).status).toBe(200);
    const res = await handleAnalyze(request(pdf()), { usage });
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("LIMIT_REACHED");
  });
  it("analyze returns 422 on extraction failure", async () => {
    const res = await handleAnalyze(request(pdf()), { usage, extract: async () => { throw new ExtractionFailed("x"); } });
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe("EXTRACTION_FAILED");
  });
  it("503 when AI is unavailable", async () => {
    const res = await handleAnalyze(request(pdf()), { usage, extract: async () => { throw new AIUnavailable("x"); } });
    expect(res.status).toBe(503);
  });
  it("500 with a generic message on unexpected errors", async () => {
    const res = await handleAnalyze(request(pdf()), { usage, extract: async () => { throw new Error("boom secret"); } });
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("INTERNAL");
    expect(body.message).not.toContain("secret");
  });
});
