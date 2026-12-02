import { beforeEach, describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { handlePdf, handleWebhook, handleCreateOrder, handleOrderStatus } from "@/lib/http/orders";
import { createMemoryStores } from "@/lib/store/memory";
import { sampleResume } from "@/lib/resume/sample";
import type { OrdersStore } from "@/lib/store/types";

let orders: OrdersStore;
beforeEach(() => { process.env.SERVICES_MODE = "mock"; orders = createMemoryStores().orders; });

const now = new Date("2026-12-10T00:00:00Z");
const get = (id: string) => handlePdf(id, { orders, now });

describe("order routes", () => {
  it("pdf: unknown uuid → 404, non-uuid → 404", async () => {
    expect((await get("00000000-0000-0000-0000-000000000000")).status).toBe(404);
    expect((await get("../etc")).status).toBe(404);
  });
  it("pdf: pending → 402", async () => {
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    expect((await get(o.id)).status).toBe(402);
  });
  it("pdf: paid → 200 application/pdf with a candidate filename", async () => {
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    await orders.markPaid(o.id, "p1", new Date("2026-12-09T00:00:00Z"));
    const res = await get(o.id);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="CV-Ana-Lucia-Torres-Ramirez.pdf"');
    expect(res.headers.get("cache-control")).toContain("no-store");
  });
  it("pdf: paid 8 days ago → 410", async () => {
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    await orders.markPaid(o.id, "p1", new Date("2026-12-02T00:00:00Z"));
    expect((await get(o.id)).status).toBe(410);
  });
  it("create order: invalid resume → 400, valid → checkoutUrl", async () => {
    const bad = await handleCreateOrder(new Request("http://x/api/orders", { method: "POST", body: JSON.stringify({ resume: { experience: 1 }, lang: "es" }) }), { orders });
    expect(bad.status).toBe(400);
    const ok = await handleCreateOrder(new Request("http://x/api/orders", { method: "POST", body: JSON.stringify({ resume: sampleResume, lang: "es" }) }), { orders });
    const body = await ok.json();
    expect(ok.status).toBe(200);
    expect(body.checkoutUrl).toContain(body.orderId);
  });
  it("order status: returns status or 404", async () => {
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    expect(await (await handleOrderStatus(o.id, { orders })).json()).toEqual({ status: "pending" });
    expect((await handleOrderStatus("00000000-0000-0000-0000-000000000000", { orders })).status).toBe(404);
  });
  it("webhook: forged signature → 401", async () => {
    const req = new Request("http://x/api/webhooks/mercadopago?type=payment&data.id=123", {
      method: "POST", body: JSON.stringify({ type: "payment", data: { id: "123" } }),
      headers: { "x-signature": "ts=1,v1=deadbeef", "x-request-id": "r1" },
    });
    expect((await handleWebhook(req, { orders, secret: "s", fetchPayment: async () => { throw new Error("must not fetch"); } })).status).toBe(401);
  });
  it("webhook: valid signature marks the order paid", async () => {
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    const v1 = createHmac("sha256", "s").update("id:123;request-id:r1;ts:1;").digest("hex");
    const req = new Request("http://x/api/webhooks/mercadopago?type=payment&data.id=123", {
      method: "POST", body: JSON.stringify({ type: "payment", data: { id: "123" } }),
      headers: { "x-signature": `ts=1,v1=${v1}`, "x-request-id": "r1" },
    });
    const res = await handleWebhook(req, { orders, secret: "s", fetchPayment: async () => ({ id: "123", status: "approved", externalReference: o.id, amount: 9.9, currency: "PEN" }) });
    expect(res.status).toBe(200);
    expect((await orders.get(o.id))?.status).toBe("paid");
  });
  it("webhook: non-payment topics → 200 without work", async () => {
    const req = new Request("http://x/api/webhooks/mercadopago?type=merchant_order&data.id=1", { method: "POST", body: "{}" });
    expect((await handleWebhook(req, { orders, secret: "s", fetchPayment: async () => { throw new Error("no"); } })).status).toBe(200);
  });
});
