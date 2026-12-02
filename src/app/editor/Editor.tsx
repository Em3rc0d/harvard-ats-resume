"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ResumePreview } from "@/components/ResumePreview";
import { loadDraft, saveDraft } from "@/components/editor/draft";
import { ResumeForm } from "@/components/editor/ResumeForm";
import { track } from "@/lib/analytics";
import type { Diagnosis } from "@/lib/diagnosis/diagnose";
import { emptyResume, type Lang, type Resume } from "@/lib/resume/schema";
import styles from "./Editor.module.css";

type Loaded = { resume: Resume; lang: Lang; diagnosis: Diagnosis | null };

export function Editor() {
  const params = useSearchParams();
  const [state, setState] = useState<Loaded | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const fresh = params.get("nuevo") === "1";
    const draft = fresh ? null : loadDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setState(draft ?? { resume: emptyResume(), lang: "es", diagnosis: null });
    track("editor_opened");
  }, [params]);

  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => saveDraft(state), 400);
    return () => clearTimeout(t);
  }, [state]);

  function showToast(message: string) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }

  async function pay() {
    if (!state) return;
    if (!state.resume.basics.name.trim()) {
      showToast("Escribe tu nombre antes de descargar.");
      return;
    }
    setPaying(true);
    saveDraft(state);
    track("checkout_started");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: state.resume, lang: state.lang }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.checkoutUrl) {
        showToast(body.message ?? "No pudimos iniciar el pago. Intenta de nuevo.");
        setPaying(false);
        return;
      }
      window.location.href = body.checkoutUrl;
    } catch {
      showToast("No pudimos conectarnos. Revisa tu internet.");
      setPaying(false);
    }
  }

  if (!state) return <div className="spinner" role="status" aria-label="Cargando" />;

  const setLang = (lang: Lang) => setState({ ...state, lang });

  return (
    <>
      <main className="wrap">
        <div className={styles.head}>
          <div>
            <h1>Tu CV formato Harvard</h1>
            <p className="hint">Se guarda automáticamente en este navegador.</p>
          </div>
          {state.diagnosis && (
            <p className={styles.scoreChip}>Puntaje inicial: <b>{state.diagnosis.score}/100</b> · <Link href="/analizar" className="linkbtn">analizar otro</Link></p>
          )}
        </div>

        {state.diagnosis && state.diagnosis.topIssues.length > 0 && (
          <details className={styles.tips}>
            <summary>Qué mejorar según tu diagnóstico</summary>
            <ul>{state.diagnosis.topIssues.map((c) => <li key={c.id}><b>{c.label}:</b> {c.tip}</li>)}</ul>
          </details>
        )}

        <div className={styles.layout}>
          <ResumeForm key={formKey} resume={state.resume} lang={state.lang} onChange={(resume) => setState({ ...state, resume })} onToast={showToast} />
          <div className={styles.previewCol}>
            <div className={styles.pvbar}>
              <span>Vista previa</span>
              <div className={styles.seg} role="group" aria-label="Idioma del CV">
                <button className={state.lang === "es" ? styles.on : ""} onClick={() => setLang("es")}>Español</button>
                <button className={state.lang === "en" ? styles.on : ""} onClick={() => setLang("en")}>English</button>
              </div>
            </div>
            <div className="sheet" data-testid="preview">
              <ResumePreview resume={state.resume} lang={state.lang} />
              <div className="wm"><span>VISTA PREVIA</span></div>
            </div>
            <button type="button" className="linkbtn" onClick={() => { setState({ resume: emptyResume(), lang: state.lang, diagnosis: null }); setFormKey((k) => k + 1); }}>
              Empezar de cero
            </button>
          </div>
        </div>
      </main>

      <div className={styles.paybar}>
        <div className="wrap">
          <span className={styles.ok}>✓ Formato Harvard · Compatible con ATS · Pago único</span>
          <button className="btn gold lg" onClick={pay} disabled={paying}>
            {paying ? "Abriendo el pago…" : "Descargar PDF — S/ 9.90"}
          </button>
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
