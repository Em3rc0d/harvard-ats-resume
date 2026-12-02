const FAILED = new Set(["rejected", "null", "cancelled", "failure"]);

/** Reads the parameters Mercado Pago appends to back_urls: a rejected/cancelled payment is shown at once instead of polling. */
export function paymentReturnStatus(params: URLSearchParams): "checking" | "failed" {
  const status = params.get("collection_status") ?? params.get("status");
  return status && FAILED.has(status) ? "failed" : "checking";
}
