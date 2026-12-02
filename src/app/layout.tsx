import type { Metadata } from "next";
import { EB_Garamond, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteFooter } from "@/components/SiteFooter";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const garamond = EB_Garamond({ subsets: ["latin"], weight: ["400", "500", "700"], style: ["normal", "italic"], variable: "--font-garamond" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "CV formato Harvard gratis: diagnóstico y PDF listo para ATS | CVEngine",
  description: "Sube tu CV y recibe gratis tu puntaje y errores principales. Te lo devolvemos mejorado en formato Harvard, compatible con ATS. PDF por S/ 9.90.",
  openGraph: {
    title: "¿Cuánto saca tu CV? Diagnóstico gratis | CVEngine",
    description: "Sube tu CV y recibe tu puntaje en segundos. Mejóralo en formato Harvard y descárgalo en PDF.",
    locale: "es_PE",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${garamond.variable}`}>
      <body>
        {children}
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
