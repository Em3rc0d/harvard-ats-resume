import { beforeEach, describe, expect, it } from "vitest";
import { handleImprove } from "@/lib/http/improve";
import { createMemoryStores } from "@/lib/store/memory";
import type { UsageStore } from "@/lib/store/types";

let usage: UsageStore;
beforeEach(() => { process.env.SERVICES_MODE = "mock"; usage = createMemoryStores().usage; });

const request = (body: unknown) => new Request("http://localhost/api/improve", {
  method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-forwarded-for": "8.8.8.8" },
});

describe("POST /api/improve", () => {
  it("400 for empty text", async () => {
    const res = await handleImprove(request({ text: "", lang: "es" }), { usage });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("INVALID_INPUT");
  });
  it("400 for malformed JSON", async () => {
    const res = await handleImprove(new Request("http://localhost/api/improve", { method: "POST", body: "{bad" }), { usage });
    expect(res.status).toBe(400);
  });
  it("200 with an improved bullet", async () => {
    const res = await handleImprove(request({ text: "hacía dashboards", lang: "es" }), { usage });
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe("improved");
  });
  it("429 after 40 improvements", async () => {
    for (let i = 0; i < 40; i++) await handleImprove(request({ text: "hacía dashboards", lang: "es" }), { usage });
    expect((await handleImprove(request({ text: "hacía dashboards", lang: "es" }), { usage })).status).toBe(429);
  });
});
