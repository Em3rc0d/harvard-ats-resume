import Link from "next/link";

export function SiteFooter() {
  const owner = process.env.NEXT_PUBLIC_OWNER_NAME?.trim();
  const ruc = process.env.NEXT_PUBLIC_OWNER_RUC?.trim();
  return (
    <footer style={{ borderTop: "1px solid var(--line)", padding: "28px 0 40px", color: "var(--muted)", fontSize: 14 }}>
      <div className="wrap" style={{ display: "flex", flexWrap: "wrap", gap: "10px 24px", justifyContent: "space-between" }}>
        <span>© {new Date().getFullYear()} CVEngine{owner ? ` · ${owner}` : ""}{ruc ? ` · RUC ${ruc}` : ""}</span>
        <nav style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
          <Link href="/terminos">Términos</Link>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/reclamaciones">📕 Libro de Reclamaciones</Link>
        </nav>
      </div>
    </footer>
  );
}
