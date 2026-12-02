import { createHash } from "node:crypto";
import { requireEnv, servicesMode } from "../env";
import { getStores } from "../store";
import type { UsageKind, UsageStore } from "../store/types";

export const LIMITS: Record<UsageKind, number> = { analyses: 5, improvements: 40 };

export function hashIp(ip: string): string {
  const salt = servicesMode() === "live" ? requireEnv("IP_HASH_SALT") : process.env.IP_HASH_SALT?.trim() || "dev-salt";
  return createHash("sha256").update(salt + ip).digest("hex");
}

/** Records one use and says whether it is within today's (UTC) limit. */
export async function consume(kind: UsageKind, ip: string, deps: { usage?: UsageStore; now?: Date } = {}): Promise<boolean> {
  const usage = deps.usage ?? getStores().usage;
  const day = (deps.now ?? new Date()).toISOString().slice(0, 10);
  const count = await usage.increment(hashIp(ip), day, kind);
  return count <= LIMITS[kind];
}
