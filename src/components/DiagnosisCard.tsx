import type { Diagnosis } from "@/lib/diagnosis/diagnose";
import styles from "./DiagnosisCard.module.css";

function verdict(score: number) {
  if (score >= 80) return "¡Buen CV! Con unos ajustes queda listo.";
  if (score >= 60) return "Tu CV está bien, pero hay mejoras importantes.";
  return "Tu CV tiene problemas que pueden hacer que te descarten.";
}

export function DiagnosisCard({ diagnosis }: { diagnosis: Diagnosis }) {
  const tone = diagnosis.score >= 80 ? styles.ok : diagnosis.score >= 60 ? styles.warn : styles.bad;
  return (
    <section className={`card ${styles.card}`} aria-label="Diagnóstico de tu CV">
      <div className={styles.head}>
        <div className={`${styles.score} ${tone}`} data-testid="score">
          <strong>{diagnosis.score}</strong><span>/100</span>
        </div>
        <div>
          <p className={styles.label}>Puntaje CVEngine</p>
          <h2 className={styles.verdict}>{verdict(diagnosis.score)}</h2>
        </div>
      </div>

      {diagnosis.topIssues.length > 0 && (
        <div className={styles.issues}>
          <h3>Lo que más te está restando</h3>
          <ol>
            {diagnosis.topIssues.map((c) => (
              <li key={c.id}><b>{c.label}:</b> {c.tip}</li>
            ))}
          </ol>
        </div>
      )}

      <ul className={styles.criteria}>
        {diagnosis.criteria.map((c) => (
          <li key={c.id}>
            <span className={`${styles.dot} ${styles[c.status]}`} aria-hidden />
            <span className={styles.name}>{c.label}</span>
            <span className={styles.pts}>{c.score}/{c.max}</span>
          </li>
        ))}
      </ul>
      <p className="hint">El Puntaje CVEngine se basa en criterios que usan reclutadores y sistemas ATS. No existe un puntaje oficial único.</p>
    </section>
  );
}
