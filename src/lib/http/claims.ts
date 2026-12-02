import { z } from "zod";
import { getStores } from "../store";
import type { ClaimsStore } from "../store/types";
import { jsonError, logError } from "./respond";

const req = (max: number) => z.string().trim().min(1).max(max);

export const ClaimSchema = z.object({
  kind: z.enum(["reclamo", "queja"]),
  name: req(160),
  docId: req(20),
  address: req(240),
  phone: req(40),
  email: z.email().max(160),
  detail: req(3000),
  request: req(2000),
  orderId: z.union([z.uuid(), z.literal("")]).default(""),
});

export async function handleClaim(request: Request, deps: { claims?: ClaimsStore } = {}): Promise<Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError("INVALID_INPUT", 400);
  }
  const body = ClaimSchema.safeParse(raw);
  if (!body.success) return jsonError("INVALID_INPUT", 400);
  try {
    const { code } = await (deps.claims ?? getStores().claims).create(body.data);
    return Response.json({ code }, { status: 201 });
  } catch (error) {
    logError("claims", error);
    return jsonError("INTERNAL", 500);
  }
}
