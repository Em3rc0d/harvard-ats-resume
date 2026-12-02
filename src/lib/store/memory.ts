import { randomUUID } from "node:crypto";
import { claimCode, type Order, type Stores } from "./types";

export function createMemoryStores(): Stores {
  const orders = new Map<string, Order>();
  const usage = new Map<string, number>();
  let claimSeq = 0;

  return {
    orders: {
      async create({ resume, lang, amountCents }) {
        const order: Order = { id: randomUUID(), resume: structuredClone(resume), lang, status: "pending", amountCents, mpPaymentId: null, createdAt: new Date(), paidAt: null };
        orders.set(order.id, order);
        return structuredClone(order);
      },
      async get(id) {
        const o = orders.get(id);
        return o ? structuredClone(o) : null;
      },
      async markPaid(id, mpPaymentId, at) {
        const o = orders.get(id);
        if (!o) throw new Error("ORDER_NOT_FOUND");
        if (o.status !== "paid") Object.assign(o, { status: "paid", mpPaymentId, paidAt: at });
        return structuredClone(o);
      },
    },
    usage: {
      async increment(ipHash, day, kind) {
        const key = `${ipHash}|${day}|${kind}`;
        const next = (usage.get(key) ?? 0) + 1;
        usage.set(key, next);
        return next;
      },
    },
    claims: {
      async create(_claim, now = new Date()) {
        claimSeq += 1;
        return { code: claimCode(claimSeq, now) };
      },
    },
  };
}
