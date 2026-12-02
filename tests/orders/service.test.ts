import { beforeEach, describe, expect, it } from "vitest";
import { createOrder, getDownloadableOrder, handlePaymentNotification, PRICE_CENTS } from "@/lib/orders/service";
import { createMemoryStores } from "@/lib/store/memory";
import { sampleResume } from "@/lib/resume/sample";
import type { OrdersStore } from "@/lib/store/types";
import type { MpPayment } from "@/lib/pay/mercadopago";

let orders: OrdersStore;
beforeEach(() => { process.env.SERVICES_MODE = "mock"; orders = createMemoryStores().orders; });

const payment = (over: Partial<MpPayment>): MpPayment => ({ id: "p1", status: "approved", externalReference: "", amount: 9.9, currency: "PEN", ...over });
const deps = (p: MpPayment) => ({ orders, fetchPayment: async () => p });

describe("orders service", () => {
  it("creates a pending order of 990 cents with a checkout url", async () => {
    const { orderId, checkoutUrl } = await createOrder(sampleResume, "es", { orders });
    expect(PRICE_CENTS).toBe(990);
    expect((await orders.get(orderId))?.amountCents).toBe(990);
    expect(checkoutUrl).toContain(orderId);
  });

  it("marks an approved PEN 9.90 payment as paid, then reports already_paid", async () => {
    const { orderId } = await createOrder(sampleResume, "es", { orders });
    const p = payment({ externalReference: orderId });
    expect(await handlePaymentNotification("p1", deps(p))).toBe("marked_paid");
    expect(await handlePaymentNotification("p1", deps(p))).toBe("already_paid");
    expect((await orders.get(orderId))?.mpPaymentId).toBe("p1");
  });

  it("ignores a wrong amount", async () => {
    const { orderId } = await createOrder(sampleResume, "es", { orders });
    expect(await handlePaymentNotification("p1", deps(payment({ externalReference: orderId, amount: 1 })))).toBe("ignored");
    expect((await orders.get(orderId))?.status).toBe("pending");
  });

  it("ignores a wrong currency", async () => {
    const { orderId } = await createOrder(sampleResume, "es", { orders });
    expect(await handlePaymentNotification("p1", deps(payment({ externalReference: orderId, currency: "USD" })))).toBe("ignored");
  });

  it("ignores payments that are not approved", async () => {
    const { orderId } = await createOrder(sampleResume, "es", { orders });
    expect(await handlePaymentNotification("p1", deps(payment({ externalReference: orderId, status: "pending" })))).toBe("ignored");
  });

  it("ignores unknown or malformed external references", async () => {
    expect(await handlePaymentNotification("p1", deps(payment({ externalReference: "00000000-0000-0000-0000-000000000000" })))).toBe("ignored");
    expect(await handlePaymentNotification("p1", deps(payment({ externalReference: "not-a-uuid" })))).toBe("ignored");
  });

  it("download states: not_found, unpaid, ok, expired after 7 days", async () => {
    const now = new Date("2026-12-10T00:00:00Z");
    expect((await getDownloadableOrder("00000000-0000-0000-0000-000000000000", now, { orders })).kind).toBe("not_found");
    expect((await getDownloadableOrder("nope", now, { orders })).kind).toBe("not_found");
    const { orderId } = await createOrder(sampleResume, "es", { orders });
    expect((await getDownloadableOrder(orderId, now, { orders })).kind).toBe("unpaid");
    await orders.markPaid(orderId, "p1", new Date("2026-12-04T00:00:00Z"));
    expect((await getDownloadableOrder(orderId, now, { orders })).kind).toBe("ok");
    expect((await getDownloadableOrder(orderId, new Date("2026-12-11T00:00:01Z"), { orders })).kind).toBe("expired");
  });
});
