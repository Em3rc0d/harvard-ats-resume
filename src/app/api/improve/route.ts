import { handleImprove } from "@/lib/http/improve";

export const runtime = "nodejs";
export const maxDuration = 30;

export function POST(req: Request) {
  return handleImprove(req);
}
