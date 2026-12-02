import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AIUnavailable, generateJson } from "@/lib/ai/gemini";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("generateJson time budget", () => {
  it("gives up within the overall budget instead of retrying past it", async () => {
    vi.stubEnv("SERVICES_MODE", "live");
    vi.stubEnv("GEMINI_API_KEY", "k");
    let calls = 0;
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
      calls += 1;
      return new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new Error("aborted"))));
    });
    const started = Date.now();
    await expect(generateJson({ system: "s", parts: [{ text: "t" }], schema: z.object({}), mock: () => ({}), budgetMs: 300 }))
      .rejects.toBeInstanceOf(AIUnavailable);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(calls).toBe(1);
  });
});
