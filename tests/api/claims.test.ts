import { describe, expect, it } from "vitest";
import { handleClaim } from "@/lib/http/claims";
import { createMemoryStores } from "@/lib/store/memory";

const valid = {
  kind: "reclamo", name: "Ana Torres", docId: "45678912", address: "Av. Arequipa 123, Lima", phone: "987654321",
  email: "ana@correo.com", detail: "Pagué y no pude descargar.", request: "Que me envíen el PDF.", orderId: "",
};
const req = (body: unknown) => new Request("http://x/api/claims", { method: "POST", body: JSON.stringify(body) });

describe("POST /api/claims", () => {
  it("201 with a claim code", async () => {
    const res = await handleClaim(req(valid), { claims: createMemoryStores().claims });
    expect(res.status).toBe(201);
    expect((await res.json()).code).toMatch(/^LR-\d{4}-\d{6}$/);
  });
  it("400 when detail is missing", async () => {
    const res = await handleClaim(req({ ...valid, detail: "" }), { claims: createMemoryStores().claims });
    expect(res.status).toBe(400);
  });
  it("400 for an invalid email or kind", async () => {
    const claims = createMemoryStores().claims;
    expect((await handleClaim(req({ ...valid, email: "nope" }), { claims })).status).toBe(400);
    expect((await handleClaim(req({ ...valid, kind: "otro" }), { claims })).status).toBe(400);
  });
});
