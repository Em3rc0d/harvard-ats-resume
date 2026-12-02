import { z } from "zod";
import { servicesMode } from "../env";
import { createOrder, getDownloadableOrder, handlePaymentNotification, UUID_RE } from "../orders/service";
import { verifyWebhookSignature, type MpPayment } from "../pay/mercadopago";
import { renderResumePdf } from "../pdf/render";
import { LangSchema, ResumeSchema } from "../resume/schema";
import { getStores } from "../store";
import type { OrdersStore } from "../store/types";
import { jsonError, logError } from "./respond";

const NO_STORE = { "Cache-Control": "private, no-store" };
const CreateBody = z.object({ resume: ResumeSchema, lang: LangSchema });

export function pdfFileName(name: string): string {
  const slug = name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `CV${slug ? `-${slug}` : ""}.pdf`;
}

export async function handleCreateOrder(req: Request, deps: { orders?: OrdersStore } = {}): Promise<Response> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError("INVALID_RESUME", 400);
  }
  const body = CreateBody.safeParse(raw);
  if (!body.success) return jsonError("INVALID_RESUME", 400);
  try {
    return Response.json(await createOrder(body.data.resume, body.data.lang, deps), { headers: NO_STORE });
  } catch (error) {
    logError("orders.create", error);
    return jsonError("INTERNAL", 500);
  }
}

export async function handleOrderStatus(id: string, deps: { orders?: OrdersStore } = {}): Promise<Response> {
  if (!UUID_RE.test(id)) return jsonError("NOT_FOUND", 404);
  try {
    const order = await (deps.orders ?? getStores().orders).get(id);
    if (!order) return jsonError("NOT_FOUND", 404);
    return Response.json({ status: order.status }, { headers: NO_STORE });
  } catch (error) {
    logError("orders.status", error);
    return jsonError("INTERNAL", 500);
  }
}

export async function handlePdf(id: string, deps: { orders?: OrdersStore; now?: Date } = {}): Promise<Response> {
  try {
    const result = await getDownloadableOrder(id, deps.now ?? new Date(), deps);
    if (result.kind === "not_found") return jsonError("NOT_FOUND", 404);
    if (result.kind === "unpaid") return jsonError("NOT_PAID", 402);
    if (result.kind === "expired") return jsonError("EXPIRED", 410);
    const bytes = await renderResumePdf(result.order.resume, result.order.lang);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfFileName(result.order.resume.basics.name)}"`,
        ...NO_STORE,
      },
    });
  } catch (error) {
    logError("orders.pdf", error);
    return jsonError("INTERNAL", 500);
  }
}

type WebhookDeps = { orders?: OrdersStore; secret?: string; fetchPayment?: (id: string) => Promise<MpPayment> };

export async function handleWebhook(req: Request, deps: WebhookDeps = {}): Promise<Response> {
  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; action?: string; data?: { id?: string | number } };
  const type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body.type ?? "";
  const dataId = url.searchParams.get("data.id") ?? (body.data?.id !== undefined ? String(body.data.id) : "");
  if (type !== "payment" || !dataId) return new Response(null, { status: 200 });

  const secret = deps.secret ?? process.env.MP_WEBHOOK_SECRET?.trim() ?? "";
  const valid = verifyWebhookSignature({
    xSignature: req.headers.get("x-signature") ?? "",
    xRequestId: req.headers.get("x-request-id") ?? "",
    dataId,
    secret,
  });
  if (!valid && !(servicesMode() === "mock" && !secret)) return jsonError("INVALID_SIGNATURE", 401);

  try {
    await handlePaymentNotification(dataId, deps);
    return new Response(null, { status: 200 });
  } catch (error) {
    logError("webhook", error);
    return jsonError("INTERNAL", 500);
  }
}
