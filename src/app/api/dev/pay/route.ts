import { servicesMode, siteUrl } from "@/lib/env";
import { UUID_RE } from "@/lib/orders/service";
import { getStores } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Mock checkout: only exists in mock mode. Marks the order paid and returns to /listo like Mercado Pago would. */
export async function GET(req: Request) {
  if (servicesMode() !== "mock") return new Response("Not found", { status: 404 });
  const id = new URL(req.url).searchParams.get("orden") ?? "";
  if (!UUID_RE.test(id)) return new Response("Not found", { status: 404 });
  const { orders } = getStores();
  if (!(await orders.get(id))) return new Response("Not found", { status: 404 });
  await orders.markPaid(id, `mock-${id.slice(0, 8)}`, new Date());
  return Response.redirect(`${siteUrl()}/listo?orden=${id}`, 303);
}
