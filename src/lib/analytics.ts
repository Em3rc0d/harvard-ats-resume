import { track as vercelTrack } from "@vercel/analytics";

export type FunnelEvent = "upload_started" | "diagnosis_shown" | "editor_opened" | "checkout_started" | "paid";

export function track(event: FunnelEvent, props?: Record<string, string | number>) {
  try {
    vercelTrack(event, props);
  } catch {
    // analytics must never break the flow
  }
}
