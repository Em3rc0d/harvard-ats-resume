import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CVEngine",
  description: "Tu CV formato Harvard, listo para ATS.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
