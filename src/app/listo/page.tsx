import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { PaymentResult } from "./PaymentResult";

export const metadata: Metadata = { title: "Tu CV | CVEngine", robots: { index: false } };

export default function DonePage() {
  return (
    <>
      <SiteHeader cta={false} />
      <main className="wrap">
        <Suspense fallback={<div className="spinner" />}>
          <PaymentResult />
        </Suspense>
      </main>
    </>
  );
}
