import { handleWebhook } from "@/lib/http/orders";

export const runtime = "nodejs";

export function POST(req: Request) {
  return handleWebhook(req);
}
