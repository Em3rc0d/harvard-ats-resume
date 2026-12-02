"use client";

import { useState } from "react";
import type { Lang } from "@/lib/resume/schema";
import styles from "./Editor.module.css";

type Suggestion = { text: string; askForMetric: boolean } | { note: string } | null;

export function BulletEditor({ value, lang, onChange, onRemove, onToast }: {
  value: string;
  lang: Lang;
  onChange: (text: string) => void;
  onRemove: () => void;
  onToast: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion>(null);

  async function improve() {
    if (!value.trim()) {
      onToast("Escribe algo primero y la IA lo mejora.");
      return;
    }
    setBusy(true);
    setSuggestion(null);
    try {
      const res = await fetch("/api/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value, lang }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) onToast(body.message ?? "No pudimos mejorar esta viñeta ahora.");
      else if (body.status === "improved") setSuggestion({ text: body.text, askForMetric: body.askForMetric });
      else if (body.reason === "guard") setSuggestion({ note: "No pudimos mejorarla sin cambiar los hechos. Prueba reescribiéndola tú." });
      else onToast("Nuestro asistente está ocupado. Intenta en un minuto.");
    } catch {
      onToast("No pudimos conectarnos. Revisa tu internet.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.bullet}>
      <div className={styles.bulletRow}>
        <textarea value={value} maxLength={400} onChange={(e) => onChange(e.target.value)} aria-label="Logro o responsabilidad" />
        <div className={styles.bulletActions}>
          <button type="button" className={styles.ai} onClick={improve} disabled={busy}>{busy ? "Mejorando…" : "✨ Mejorar"}</button>
          <button type="button" className={styles.remove} onClick={onRemove} aria-label="Eliminar viñeta">✕</button>
        </div>
      </div>
      {suggestion && "text" in suggestion && (
        <div className={styles.suggestion} data-testid="suggestion">
          <p className={styles.suggestionLabel}>Sugerencia</p>
          <p>{suggestion.text}</p>
          {suggestion.askForMetric && <p className="hint">Agrega una cifra si la tienes (ej. cuántos, cuánto %).</p>}
          <div className={styles.suggestionActions}>
            <button type="button" className="btn" onClick={() => { onChange(suggestion.text); setSuggestion(null); }}>Aceptar</button>
            <button type="button" className="btn ghost" onClick={() => setSuggestion(null)}>Descartar</button>
          </div>
        </div>
      )}
      {suggestion && "note" in suggestion && <p className="hint">{suggestion.note}</p>}
    </div>
  );
}
