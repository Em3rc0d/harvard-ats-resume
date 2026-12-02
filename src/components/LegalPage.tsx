import { SiteHeader } from "./SiteHeader";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ maxWidth: 760, padding: "40px 16px 64px", lineHeight: 1.65 }}>
        <h1 style={{ letterSpacing: "-.02em" }}>{title}</h1>
        {children}
      </main>
    </>
  );
}

export function ownerLine() {
  const owner = process.env.NEXT_PUBLIC_OWNER_NAME?.trim() || "[Nombre del titular]";
  const ruc = process.env.NEXT_PUBLIC_OWNER_RUC?.trim() || "[RUC]";
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "[correo de contacto]";
  return { owner, ruc, email };
}
