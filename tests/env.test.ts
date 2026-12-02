import { afterEach, describe, expect, it, vi } from "vitest";
import { requireEnv, servicesMode, siteUrl } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("env", () => {
  it("is mock when SERVICES_MODE=mock", () => {
    vi.stubEnv("SERVICES_MODE", "mock");
    expect(servicesMode()).toBe("mock");
  });
  it("is live when SERVICES_MODE=live", () => {
    vi.stubEnv("SERVICES_MODE", "live");
    expect(servicesMode()).toBe("live");
  });
  it("defaults to mock outside production without a Gemini key", () => {
    vi.stubEnv("SERVICES_MODE", "");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(servicesMode()).toBe("mock");
  });
  it("requireEnv throws for missing variables", () => {
    expect(() => requireEnv("NOPE")).toThrow("MISSING_ENV:NOPE");
  });
  it("siteUrl falls back to localhost without trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://cvengine.pe/");
    expect(siteUrl()).toBe("https://cvengine.pe");
  });
});

describe("production safety", () => {
  it("never runs mock services on a Vercel production deployment", () => {
    vi.stubEnv("SERVICES_MODE", "mock");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(servicesMode()).toBe("live");
  });
  it("still allows mock on Vercel previews", () => {
    vi.stubEnv("SERVICES_MODE", "mock");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(servicesMode()).toBe("mock");
  });
});
