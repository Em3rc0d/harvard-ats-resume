import { z } from "zod";
import { improveBullet } from "../ai/improve";
import { LangSchema } from "../resume/schema";
import type { UsageStore } from "../store/types";
import { consume } from "../usage/limit";
import { clientIp, jsonError, logError } from "./respond";

const Body = z.object({ text: z.string().trim().min(1).max(400), lang: LangSchema });

export async function handleImprove(req: Request, deps: { usage?: UsageStore } = {}): Promise<Response> {
  try {
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return jsonError("INVALID_INPUT", 400);
    }
    const body = Body.safeParse(raw);
    if (!body.success) return jsonError("INVALID_INPUT", 400);
    if (!(await consume("improvements", clientIp(req), { usage: deps.usage }))) return jsonError("LIMIT_REACHED", 429);
    return Response.json(await improveBullet(body.data.text, body.data.lang), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logError("improve", error);
    return jsonError("INTERNAL", 500);
  }
}
