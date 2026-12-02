import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnv } from "../env";
import { ResumeSchema, LangSchema } from "../resume/schema";
import { claimCode, type Order, type Stores } from "./types";

type OrderRow = {
  id: string; resume: unknown; lang: string; status: "pending" | "paid"; amount_cents: number;
  mp_payment_id: string | null; created_at: string; paid_at: string | null;
};

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    resume: ResumeSchema.parse(row.resume),
    lang: LangSchema.parse(row.lang),
    status: row.status,
    amountCents: row.amount_cents,
    mpPaymentId: row.mp_payment_id,
    createdAt: new Date(row.created_at),
    paidAt: row.paid_at ? new Date(row.paid_at) : null,
  };
}

function fail(op: string, error: { message: string } | null): never {
  throw new Error(`SUPABASE_${op}_FAILED:${error?.message ?? "unknown"}`);
}

export function createSupabaseStores(client: SupabaseClient = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } })): Stores {
  return {
    orders: {
      async create({ resume, lang, amountCents }) {
        const { data, error } = await client.from("orders").insert({ resume, lang, amount_cents: amountCents }).select().single();
        if (error || !data) fail("ORDER_CREATE", error);
        return toOrder(data as OrderRow);
      },
      async get(id) {
        const { data, error } = await client.from("orders").select().eq("id", id).maybeSingle();
        if (error) fail("ORDER_GET", error);
        return data ? toOrder(data as OrderRow) : null;
      },
      async markPaid(id, mpPaymentId, at) {
        const { error } = await client.from("orders")
          .update({ status: "paid", mp_payment_id: mpPaymentId, paid_at: at.toISOString() })
          .eq("id", id).eq("status", "pending");
        if (error) fail("ORDER_MARK_PAID", error);
        const { data, error: readError } = await client.from("orders").select().eq("id", id).single();
        if (readError || !data) fail("ORDER_MARK_PAID_READ", readError);
        return toOrder(data as OrderRow);
      },
    },
    usage: {
      async increment(ipHash, day, kind) {
        const { data, error } = await client.rpc("increment_usage", { p_ip_hash: ipHash, p_day: day, p_kind: kind });
        if (error) fail("USAGE_INCREMENT", error);
        return Number(data);
      },
    },
    claims: {
      async create(claim, now = new Date()) {
        const { data, error } = await client.from("claims").insert({
          kind: claim.kind, name: claim.name, doc_id: claim.docId, address: claim.address, phone: claim.phone,
          email: claim.email, detail: claim.detail, request: claim.request, order_id: claim.orderId || null,
        }).select("seq").single();
        if (error || !data) fail("CLAIM_CREATE", error);
        return { code: claimCode(Number((data as { seq: number }).seq), now) };
      },
    },
  };
}
