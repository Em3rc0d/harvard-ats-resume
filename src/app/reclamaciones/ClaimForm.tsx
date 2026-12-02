"use client";

import { useState } from "react";

const FIELDS = [
  ["name", "Nombre completo", "text"],
  ["docId", "DNI / CE", "text"],
  ["address", "Domicilio", "text"],
  ["phone", "Teléfono", "tel"],
  ["email", "Correo electrónico", "email"],
  ["orderId", "Número de orden (opcional)", "text"],
] as const;

export function ClaimForm() {
  const [state, setState] = useState<{ kind: "idle" | "sending" } | { kind: "done"; code: string } | { kind: "error"; message: string }>({ kind: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setState({ kind: "error", message: res.status === 400 ? "Revisa los datos: todos los campos son obligatorios (excepto el número de orden) y el correo debe ser válido." : "No pudimos registrar tu reclamo. Intenta de nuevo." });
      else setState({ kind: "done", code: body.code });
    } catch {
      setState({ kind: "error", message: "No pudimos conectarnos. Intenta de nuevo." });
    }
  }

  if (state.kind === "done") {
    return (
      <div className="card" role="status">
        <h2 style={{ marginTop: 0 }}>Registramos tu hoja de reclamación</h2>
        <p>Código: <b>{state.code}</b>. Guárdalo. Te responderemos al correo indicado en un máximo de 15 días hábiles.</p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit}>
      <label>Tipo</label>
      <select name="kind" defaultValue="reclamo">
        <option value="reclamo">Reclamo</option>
        <option value="queja">Queja</option>
      </select>
      {FIELDS.map(([name, label, type]) => (
        <div key={name}>
          <label htmlFor={name}>{label}</label>
          <input id={name} name={name} type={type} required={name !== "orderId"} />
        </div>
      ))}
      <label htmlFor="detail">Detalle</label>
      <textarea id="detail" name="detail" required maxLength={3000} />
      <label htmlFor="request">Pedido (qué solicitas)</label>
      <textarea id="request" name="request" required maxLength={2000} />
      {state.kind === "error" && <p className="alert" role="alert">{state.message}</p>}
      <button className="btn" style={{ marginTop: 16 }} disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
