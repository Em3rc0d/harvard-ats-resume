import { createCheckout, fetchPayment as fetchMpPayment, type MpPayment } from "../pay/mercadopago";
import type { Lang, Resume } from "../resume/schema";
import { getStores } from "../store";
import type { Order, OrdersStore } from "../store/types";

export const PRICE_CENTS = 990;
export const DOWNLOAD_DAYS = 7;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Deps = { orders?: OrdersStore };

export async function createOrder(resume: Resume, lang: Lang, deps: Deps = {}): Promise<{ orderId: string; checkoutUrl: string }> {
  const orders = deps.orders ?? getStores().orders;
  const order = await orders.create({ resume, lang, amountCents: PRICE_CENTS });
  const { checkoutUrl } = await createCheckout(order);
  return { orderId: order.id, checkoutUrl };
}

export async function handlePaymentNotification(
  paymentId: string,
  deps: Deps & { fetchPayment?: (id: string) => Promise<MpPayment> } = {},
): Promise<"marked_paid" | "already_paid" | "ignored"> {
  const orders = deps.orders ?? getStores().orders;
  const payment = await (deps.fetchPayment ?? fetchMpPayment)(paymentId);
  if (payment.status !== "approved" || payment.currency !== "PEN") return "ignored";
  if (!UUID_RE.test(payment.externalReference)) return "ignored";
  const order = await orders.get(payment.externalReference);
  if (!order || Math.round(payment.amount * 100) !== order.amountCents) return "ignored";
  if (order.status === "paid") return "already_paid";
  await orders.markPaid(order.id, payment.id, new Date());
  return "marked_paid";
}

export type Downloadable = { kind: "ok"; order: Order } | { kind: "not_found" } | { kind: "unpaid" } | { kind: "expired" };

export async function getDownloadableOrder(id: string, now: Date, deps: Deps = {}): Promise<Downloadable> {
  if (!UUID_RE.test(id)) return { kind: "not_found" };
  const order = await (deps.orders ?? getStores().orders).get(id);
  if (!order) return { kind: "not_found" };
  if (order.status !== "paid" || !order.paidAt) return { kind: "unpaid" };
  if (now.getTime() > order.paidAt.getTime() + DOWNLOAD_DAYS * 86_400_000) return { kind: "expired" };
  return { kind: "ok", order };
}
