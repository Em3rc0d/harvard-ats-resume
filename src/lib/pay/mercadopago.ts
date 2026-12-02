import { createHmac, timingSafeEqual } from "node:crypto";
import { requireEnv, servicesMode, siteUrl } from "../env";
import type { Order } from "../store/types";

const API = "https://api.mercadopago.com";

export type MpPayment = { id: string; status: string; externalReference: string; amount: number; currency: string };

export async function createCheckout(order: Order): Promise<{ checkoutUrl: string }> {
  const back = `${siteUrl()}/listo?orden=${order.id}`;
  if (servicesMode() === "mock") return { checkoutUrl: `${siteUrl()}/api/dev/pay?orden=${order.id}` };

  const res = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${requireEnv("MP_ACCESS_TOKEN")}`, "X-Idempotency-Key": order.id },
    body: JSON.stringify({
      items: [{ id: "cv-harvard-pdf", title: "CV formato Harvard (PDF)", quantity: 1, unit_price: order.amountCents / 100, currency_id: "PEN" }],
      external_reference: order.id,
      notification_url: `${siteUrl()}/api/webhooks/mercadopago`,
      back_urls: { success: back, pending: back, failure: back },
      auto_return: "approved",
      statement_descriptor: "CVENGINE",
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`MP_PREFERENCE_FAILED:${res.status}`);
  const body = (await res.json()) as { init_point?: string };
  if (!body.init_point) throw new Error("MP_PREFERENCE_NO_INIT_POINT");
  return { checkoutUrl: body.init_point };
}

export async function fetchPayment(paymentId: string): Promise<MpPayment> {
  const res = await fetch(`${API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${requireEnv("MP_ACCESS_TOKEN")}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`MP_PAYMENT_FETCH_FAILED:${res.status}`);
  const p = (await res.json()) as { id: number | string; status: string; external_reference: string | null; transaction_amount: number; currency_id: string };
  return { id: String(p.id), status: p.status, externalReference: p.external_reference ?? "", amount: p.transaction_amount, currency: p.currency_id };
}

/** Validates Mercado Pago's x-signature header (HMAC-SHA256 over id, request-id and ts). */
export function verifyWebhookSignature(input: { xSignature: string; xRequestId: string; dataId: string; secret: string }): boolean {
  const parts = Object.fromEntries(
    input.xSignature.split(",").map((p) => p.split("=").map((s) => s.trim())).filter((kv) => kv.length === 2),
  ) as Record<string, string>;
  const { ts, v1 } = parts;
  if (!ts || !v1 || !input.secret || !input.dataId || !/^[0-9a-f]+$/i.test(v1)) return false;
  const manifest = `id:${input.dataId.toLowerCase()};request-id:${input.xRequestId};ts:${ts};`;
  const expected = createHmac("sha256", input.secret).update(manifest).digest();
  const given = Buffer.from(v1, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
