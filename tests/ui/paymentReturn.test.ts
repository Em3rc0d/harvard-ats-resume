import { describe, expect, it } from "vitest";
import { paymentReturnStatus } from "@/app/listo/paymentReturn";

const p = (q: string) => new URLSearchParams(q);

describe("paymentReturnStatus", () => {
  it("is failed for rejected or cancelled payments", () => {
    expect(paymentReturnStatus(p("orden=x&collection_status=rejected&status=rejected"))).toBe("failed");
    expect(paymentReturnStatus(p("orden=x&collection_status=null&status=null"))).toBe("failed");
  });
  it("keeps checking for approved, pending, in_process or no parameters", () => {
    expect(paymentReturnStatus(p("orden=x&collection_status=approved"))).toBe("checking");
    expect(paymentReturnStatus(p("orden=x&collection_status=pending"))).toBe("checking");
    expect(paymentReturnStatus(p("orden=x&collection_status=in_process"))).toBe("checking");
    expect(paymentReturnStatus(p("orden=x"))).toBe("checking");
  });
});
