"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { paymentReturnStatus } from "./paymentReturn";
import styles from "./PaymentResult.module.css";

type Status = "checking" | "paid" | "pending" | "not_found" | "error" | "failed";

const POLL_MS = 2000;
const MAX_POLLS = 30;

export function PaymentResult() {
  const params = useSearchParams();
  const id = params.get("orden") ?? "";
  const [status, setStatus] = useState<Status>(() => paymentReturnStatus(params));
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (status === "failed") return;
    let cancelled = false;
    let polls = 0;
    async function check() {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 404) return setStatus("not_found");
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        if (body.status === "paid") {
          setStatus("paid");
          track("paid");
          return;
        }
        polls += 1;
        if (polls >= MAX_POLLS) return setStatus("pending");
        setTimeout(check, POLL_MS);
      } catch {
        if (!cancelled) setStatus("error");
      }
    }
    check();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- polling restarts only on a new order or an explicit retry
  }, [id, round]);

  const retry = () => { setStatus("checking"); setRound((r) => r + 1); };
  const link = typeof window !== "undefined" ? window.location.href : "";

  if (status === "paid") {
    return (
      <div className={styles.box}>
        <div className={styles.check} aria-hidden>✓</div>
        <h1>¡Pago confirmado!</h1>
        <p className={styles.lead}>Tu CV formato Harvard está listo.</p>
        <a className="btn gold lg" href={`/api/orders/${id}/pdf`} download data-testid="download">⬇ Descargar mi CV (PDF)</a>
        <div className={`card ${styles.save}`}>
          <b>Guarda este link</b>
          <p>Puedes volver a descargar tu CV durante 7 días:</p>
          <code>{link}</code>
        </div>
        <Link href="/analizar" className="linkbtn">Analizar otro CV</Link>
      </div>
    );
  }

  if (status === "checking") {
    return (
      <div className={styles.box} role="status">
        <div className="spinner" />
        <h1>Confirmando tu pago…</h1>
        <p className={styles.lead}>Esperando la confirmación de Mercado Pago. No cierres esta página.</p>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className={styles.box}>
        <h1>Tu pago no se completó</h1>
        <p className={styles.lead}>No se hizo ningún cobro. Tu CV sigue guardado en el editor: puedes intentarlo de nuevo con otra tarjeta o con Yape.</p>
        <Link href="/editor" className="btn gold lg">Volver al editor e intentar de nuevo</Link>
      </div>
    );
  }

  return (
    <div className={styles.box}>
      <h1>{status === "not_found" ? "No encontramos tu orden" : status === "pending" ? "Tu pago está en proceso" : "No pudimos verificar tu pago"}</h1>
      <p className={styles.lead}>
        {status === "not_found"
          ? "Revisa que el link esté completo."
          : status === "pending"
            ? "Algunos pagos tardan unos minutos en confirmarse. Esta página se puede actualizar en cualquier momento."
            : "Revisa tu conexión e inténtalo de nuevo."}
      </p>
      {status !== "not_found" && <button className="btn" onClick={retry}>Volver a verificar</button>}
      <Link href="/editor" className="linkbtn">Volver al editor</Link>
      <p className="hint">¿Pagaste y no aparece? Escríbenos desde el <Link href="/reclamaciones">Libro de Reclamaciones</Link> con tu número de orden.</p>
    </div>
  );
}
