import { handleOrderStatus } from "@/lib/http/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleOrderStatus((await params).id);
}
