import type { Lang, Resume } from "../resume/schema";

export type OrderStatus = "pending" | "paid";
export type Order = {
  id: string;
  resume: Resume;
  lang: Lang;
  status: OrderStatus;
  amountCents: number;
  mpPaymentId: string | null;
  createdAt: Date;
  paidAt: Date | null;
};

export interface OrdersStore {
  create(o: { resume: Resume; lang: Lang; amountCents: number }): Promise<Order>;
  get(id: string): Promise<Order | null>;
  /** Idempotent: an already paid order is returned unchanged. */
  markPaid(id: string, mpPaymentId: string, at: Date): Promise<Order>;
}

export type UsageKind = "analyses" | "improvements";
export interface UsageStore {
  /** Atomically increments and returns the new count. */
  increment(ipHash: string, day: string, kind: UsageKind): Promise<number>;
}

export type Claim = {
  kind: "reclamo" | "queja";
  name: string;
  docId: string;
  address: string;
  phone: string;
  email: string;
  detail: string;
  request: string;
  orderId: string;
};
export interface ClaimsStore {
  create(c: Claim, now?: Date): Promise<{ code: string }>;
}

export type Stores = { orders: OrdersStore; usage: UsageStore; claims: ClaimsStore };

export function claimCode(seq: number, at: Date): string {
  return `LR-${at.getUTCFullYear()}-${String(seq).padStart(6, "0")}`;
}
