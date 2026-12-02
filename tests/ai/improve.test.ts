import { describe, expect, it } from "vitest";
import { improveBullet } from "@/lib/ai/improve";
import { AIUnavailable } from "@/lib/ai/gemini";

const answering = (value: unknown) => ({ generateJson: (async () => value) as never });

describe("improveBullet", () => {
  it("returns the improved text", async () => {
    const r = await improveBullet("hacía dashboards en power bi", "es", answering({ text: "Diseñé dashboards en Power BI.", askForMetric: true }));
    expect(r).toEqual({ status: "improved", text: "Diseñé dashboards en Power BI.", askForMetric: true });
  });
  it("discards output that adds facts", async () => {
    const r = await improveBullet("hacía dashboards", "es", answering({ text: "Diseñé 12 dashboards en Google.", askForMetric: false }));
    expect(r).toEqual({ status: "unchanged", reason: "guard" });
  });
  it("reports AI unavailability", async () => {
    const r = await improveBullet("hacía dashboards", "es", { generateJson: (async () => { throw new AIUnavailable("down"); }) as never });
    expect(r).toEqual({ status: "unchanged", reason: "ai_unavailable" });
  });
  it("mock mode capitalizes and adds a period", async () => {
    process.env.SERVICES_MODE = "mock";
    const r = await improveBullet("hacía dashboards en power bi", "es");
    expect(r).toEqual({ status: "improved", text: "Hacía dashboards en power bi.", askForMetric: true });
  });
});
