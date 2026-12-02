import Link from "next/link";

export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <nav className="topnav">
      <div className="wrap">
        <Link href="/" className="logo"><i>C</i>CVEngine</Link>
        {cta && (
          <div className="navlinks">
            <Link href="/#precio" className="btn ghost">Precio</Link>
            <Link href="/analizar" className="btn">Analizar mi CV</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
