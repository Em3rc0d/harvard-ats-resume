import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { Analyzer } from "./Analyzer";

export const metadata: Metadata = {
  title: "Analiza tu CV gratis | CVEngine",
  description: "Sube tu CV en PDF o Word y recibe en segundos tu puntaje y los errores que te están restando.",
};

export default function AnalyzePage() {
  return (
    <>
      <SiteHeader cta={false} />
      <main className="wrap">
        <Analyzer />
      </main>
    </>
  );
}
