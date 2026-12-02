import { handleClaim } from "@/lib/http/claims";

export const runtime = "nodejs";

export function POST(req: Request) {
  return handleClaim(req);
}
