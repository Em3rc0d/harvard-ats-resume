import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature } from "@/lib/pay/mercadopago";

const secret = "s3cret";
function sign(dataId: string, requestId: string, ts = "1700000000") {
  const v1 = createHmac("sha256", secret).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest("hex");
  return `ts=${ts},v1=${v1}`;
}

describe("verifyWebhookSignature", () => {
  it("accepts a valid signature", () => {
    expect(verifyWebhookSignature({ xSignature: sign("123", "req-1"), xRequestId: "req-1", dataId: "123", secret })).toBe(true);
  });
  it("rejects a tampered signature", () => {
    const bad = sign("123", "req-1").replace(/v1=./, "v1=0");
    expect(verifyWebhookSignature({ xSignature: bad, xRequestId: "req-1", dataId: "123", secret })).toBe(false);
  });
  it("rejects a signature for another payment", () => {
    expect(verifyWebhookSignature({ xSignature: sign("999", "req-1"), xRequestId: "req-1", dataId: "123", secret })).toBe(false);
  });
  it("rejects malformed headers", () => {
    expect(verifyWebhookSignature({ xSignature: "garbage", xRequestId: "req-1", dataId: "123", secret })).toBe(false);
    expect(verifyWebhookSignature({ xSignature: "", xRequestId: "", dataId: "123", secret })).toBe(false);
  });
});
