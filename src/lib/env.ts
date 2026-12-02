export type ServicesMode = "live" | "mock";

export function servicesMode(): ServicesMode {
  // A production deployment must never simulate payments (mock checkout would give PDFs away).
  if (process.env.VERCEL_ENV === "production") return "live";
  const explicit = process.env.SERVICES_MODE?.trim();
  if (explicit === "mock" || explicit === "live") return explicit;
  if (process.env.NODE_ENV !== "production" && !process.env.GEMINI_API_KEY?.trim()) return "mock";
  return "live";
}

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`MISSING_ENV:${name}`);
  return value;
}

export function siteUrl(): string {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (value || "http://localhost:3000").replace(/\/+$/, "");
}
