import { describe, expect, it } from "vitest";
import { consume, hashIp, LIMITS } from "@/lib/usage/limit";
import { createMemoryStores } from "@/lib/store/memory";

describe("usage limits", () => {
  it("allows 5 analyses per ip per day", async () => {
    const { usage } = createMemoryStores();
    const now = new Date("2026-12-02T12:00:00Z");
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await consume("analyses", "1.1.1.1", { usage, now }));
    expect(results).toEqual([true, true, true, true, true, false]);
    expect(await consume("analyses", "2.2.2.2", { usage, now })).toBe(true);
    expect(await consume("analyses", "1.1.1.1", { usage, now: new Date("2026-12-03T00:00:01Z") })).toBe(true);
  });
  it("allows 40 improvements", () => {
    expect(LIMITS).toEqual({ analyses: 5, improvements: 40 });
  });
  it("hashes ips without exposing them", () => {
    expect(hashIp("1.1.1.1")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp("1.1.1.1")).not.toBe(hashIp("1.1.1.2"));
  });
});

describe("ip hash salt", () => {
  it("is required in live mode", async () => {
    const { vi } = await import("vitest");
    vi.stubEnv("SERVICES_MODE", "live");
    vi.stubEnv("IP_HASH_SALT", "");
    expect(() => hashIp("1.1.1.1")).toThrow("MISSING_ENV:IP_HASH_SALT");
    vi.unstubAllEnvs();
  });
});
