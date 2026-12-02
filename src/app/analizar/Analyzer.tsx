"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DiagnosisCard } from "@/components/DiagnosisCard";
import { saveDraft } from "@/components/editor/draft";
import { track } from "@/lib/analytics";
import type { Diagnosis } from "@/lib/diagnosis/diagnose";
import { emptyResume, type Resume } from "@/lib/resume/schema";
import styles from "./Analyzer.module.css";

type State =
  | { kind: "idle" }
  | { kind: "loading"; fileName: string }
  | { kind: "done"; resume: Resume; diagnosis: Diagnosis }
  | { kind: "error"; message: string; offerManual: boolean };

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function Analyzer() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);

  async function analyze(file: File) {
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      setState({ kind: "error", message: "Solo aceptamos archivos PDF o Word (.docx).", offerManual: false });
      return;
    }
    if (file.size > MAX_BYTES) {
      setState({ kind: "error", message: "El archivo pesa más de 5 MB. Prueba con una versión más liviana.", offerManual: false });
      return;
    }
    setState({ kind: "loading", fileName: file.name });
    track("upload_started");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({
          kind: "error",
          message: body.message ?? "Ocurrió un error inesperado. Intenta de nuevo.",
          offerManual: ["EXTRACTION_FAILED", "AI_UNAVAILABLE", "LIMIT_REACHED", "INTERNAL"].includes(body.error),
        });
        return;
      }
      setState({ kind: "done", resume: body.resume, diagnosis: body.diagnosis });
      track("diagnosis_shown", { score: body.diagnosis.score });
    } catch {
      setState({ kind: "error", message: "No pudimos conectarnos. Revisa tu internet e intenta de nuevo.", offerManual: true });
    }
  }

  function goToEditor(resume: Resume, diagnosis: Diagnosis | null) {
    saveDraft({ resume, lang: "es", diagnosis });
    router.push("/editor");
  }

  if (state.kind === "done") {
    return (
      <div className={styles.result}>
        <DiagnosisCard diagnosis={state.diagnosis} />
        <div className={styles.next}>
          <div>
            <h2>Arreglémoslo ahora</h2>
            <p>Abrimos tu CV en formato Harvard. Mejora cada viñeta con IA (sin inventar nada), revisa la vista previa y descárgalo listo para postular.</p>
          </div>
          <button className="btn gold lg" onClick={() => goToEditor(state.resume, state.diagnosis)}>Mejorar mi CV →</button>
          <button className="linkbtn" onClick={() => setState({ kind: "idle" })}>Analizar otro archivo</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1>Sube tu CV y recibe tu diagnóstico gratis</h1>
      <p className={styles.lead}>En segundos te decimos tu puntaje y qué te está restando. Tu archivo no se guarda.</p>

      <div
        className={`${styles.drop} ${dragging ? styles.dragging : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) analyze(f); }}
      >
        {state.kind === "loading" ? (
          <div role="status">
            <div className="spinner" />
            <p><b>Analizando tu CV…</b></p>
            <p className="hint">{state.fileName}</p>
          </div>
        ) : (
          <>
            <p className={styles.icon} aria-hidden>📄</p>
            <p><b>Arrastra tu CV aquí</b> o</p>
            <button className="btn" onClick={() => input.current?.click()}>Elegir archivo</button>
            <p className="hint">PDF o Word (.docx), máximo 5 MB</p>
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              hidden
              data-testid="file-input"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) analyze(f); e.target.value = ""; }}
            />
          </>
        )}
      </div>

      {state.kind === "error" && (
        <div className="alert" role="alert">
          <p style={{ margin: 0 }}>{state.message}</p>
          {state.offerManual && (
            <button className="linkbtn" onClick={() => goToEditor(emptyResume(), null)}>Llenar mis datos a mano →</button>
          )}
        </div>
      )}

      <p className={styles.alt}>¿No tienes CV? <Link href="/editor?nuevo=1" className="linkbtn">Créalo desde cero</Link></p>
    </div>
  );
}
