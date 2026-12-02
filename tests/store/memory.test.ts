import { describe, expect, it } from "vitest";
import { createMemoryStores } from "@/lib/store/memory";
import { sampleResume } from "@/lib/resume/sample";

describe("memory stores", () => {
  it("creates and reads orders", async () => {
    const { orders } = createMemoryStores();
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    expect(o.status).toBe("pending");
    expect(o.id).toMatch(/^[0-9a-f-]{36}$/);
    expect((await orders.get(o.id))?.resume.basics.name).toBe(sampleResume.basics.name);
    expect(await orders.get("00000000-0000-0000-0000-000000000000")).toBeNull();
  });

  it("markPaid is idempotent and keeps the first paidAt", async () => {
    const { orders } = createMemoryStores();
    const o = await orders.create({ resume: sampleResume, lang: "es", amountCents: 990 });
    const first = await orders.markPaid(o.id, "mp-1", new Date("2026-12-01T10:00:00Z"));
    const second = await orders.markPaid(o.id, "mp-1", new Date("2026-12-02T10:00:00Z"));
    expect(first.status).toBe("paid");
    expect(second.paidAt?.toISOString()).toBe("2026-12-01T10:00:00.000Z");
  });

  it("increments usage per ip, day and kind", async () => {
    const { usage } = createMemoryStores();
    expect(await usage.increment("ip", "2026-12-02", "analyses")).toBe(1);
    expect(await usage.increment("ip", "2026-12-02", "analyses")).toBe(2);
    expect(await usage.increment("ip", "2026-12-02", "improvements")).toBe(1);
    expect(await usage.increment("ip", "2026-12-03", "analyses")).toBe(1);
  });

  it("issues sequential claim codes", async () => {
    const { claims } = createMemoryStores();
    const claim = { kind: "reclamo" as const, name: "A", docId: "1", address: "x", phone: "1", email: "a@b.c", detail: "d", request: "r", orderId: "" };
    expect((await claims.create(claim, new Date("2026-05-01"))).code).toBe("LR-2026-000001");
    expect((await claims.create(claim, new Date("2026-05-01"))).code).toBe("LR-2026-000002");
  });
});
