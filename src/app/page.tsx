import Link from "next/link";
import { ResumePreview } from "@/components/ResumePreview";
import { SiteHeader } from "@/components/SiteHeader";
import { sampleResume } from "@/lib/resume/sample";
import styles from "./page.module.css";

const CRITERIA = [
  ["Datos de contacto", "Que el reclutador pueda llamarte sin buscar."],
  ["Secciones esenciales", "Experiencia, educación y habilidades, en su lugar."],
  ["Verbos de acción", "Viñetas que empiezan con lo que hiciste."],
  ["Resultados medibles", "Cifras que prueban tu impacto."],
  ["Extensión", "Una página si tienes menos de 10 años de experiencia."],
  ["Fechas", "Completas y de la más reciente a la más antigua."],
  ["Lectura por ATS", "Sin tablas, columnas ni texto en imágenes."],
  ["Redacción", "Sin «yo», sin errores, viñetas cortas."],
];

const FAQ = [
  ["¿Qué es el formato Harvard?", "Es un CV sobrio, de una página, con secciones claras y fechas alineadas. Lo prefieren los reclutadores y los sistemas automáticos (ATS) porque se lee sin errores."],
  ["¿El puntaje es oficial?", "Es el Puntaje CVEngine, basado en criterios que usan los reclutadores y los ATS; no existe un puntaje oficial único."],
  ["¿La IA inventa experiencia?", "No. Solo mejora la redacción de lo que tú escribiste y tú apruebas cada cambio. Nunca agrega empresas, cargos, fechas ni cifras."],
  ["¿Cómo pago?", "Con Mercado Pago: tarjeta de crédito o débito, o Yape. La descarga se habilita apenas se confirma el pago."],
  ["¿Guardan mis datos?", "Tu archivo no se guarda: se analiza y se descarta. Tu borrador vive en tu navegador. Solo guardamos tu CV al pagar, para que puedas volver a descargarlo durante 7 días."],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="wrap">
          <div className={styles.hero}>
            <div>
              <span className="pill">Formato Harvard · Compatible con ATS</span>
              <h1>¿Cuánto saca tu CV? <em>Descúbrelo gratis.</em></h1>
              <p className={styles.lead}>Sube tu CV y en segundos recibe tu puntaje y los errores que te están restando. Luego mejóralo en formato Harvard y descárgalo listo para postular.</p>
              <div className={styles.ctas}>
                <Link href="/analizar" className="btn gold lg">Sube tu CV y recibe tu diagnóstico gratis →</Link>
                <Link href="/editor?nuevo=1" className="btn ghost lg">No tengo CV</Link>
              </div>
              <div className={styles.trust}><span><b>Sin registro</b></span><span>PDF por <b>S/ 9.90</b></span><span>Yape · tarjeta</span></div>
            </div>
            <div className={styles.paper} aria-hidden>
              <div className={styles.paperBack} />
              <div className={`sheet ${styles.paperFront}`}><ResumePreview resume={sampleResume} lang="es" /></div>
            </div>
          </div>
        </section>

        <section className={styles.band} id="como">
          <div className="wrap">
            <h2>Cómo funciona</h2>
            <div className={styles.grid3}>
              <div className="card"><div className={styles.n}>1</div><h3>Sube tu CV</h3><p>PDF o Word. Sin cuenta. Tu archivo no se guarda.</p></div>
              <div className="card"><div className={styles.n}>2</div><h3>Recibe tu diagnóstico</h3><p>Un puntaje de 0 a 100 y los 3 problemas que más te restan.</p></div>
              <div className="card"><div className={styles.n}>3</div><h3>Mejora y descarga</h3><p>Editor Harvard con IA que no inventa nada. PDF listo para ATS.</p></div>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className="wrap">
            <h2>Qué revisamos</h2>
            <div className={styles.grid4}>
              {CRITERIA.map(([t, d]) => (
                <div key={t} className={styles.crit}><b>{t}</b><span>{d}</span></div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.band} id="precio">
          <div className="wrap">
            <h2>Un solo precio, sin suscripciones</h2>
            <div className={styles.price}>
              <div className="card">
                <h3>Diagnóstico y editor</h3>
                <div className={styles.amount}>Gratis</div>
                <ul className={styles.check}><li>Puntaje y errores principales</li><li>Editor con IA</li><li>Vista previa en vivo</li><li className={styles.no}>Descarga en PDF</li></ul>
              </div>
              <div className={`card ${styles.best}`}>
                <span className={styles.tag}>Lo que todos eligen</span>
                <h3>CV Harvard en PDF</h3>
                <div className={styles.amount}>S/ 9.90 <small>pago único</small></div>
                <ul className={styles.check}><li>PDF sin marca de agua</li><li>Español o inglés</li><li>Compatible con ATS</li><li>Re-descarga durante 7 días</li></ul>
                <Link href="/analizar" className="btn" style={{ width: "100%", marginTop: 16 }}>Empezar</Link>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.band}>
          <div className="wrap">
            <h2>Preguntas frecuentes</h2>
            {FAQ.map(([q, a]) => (
              <details key={q} className={styles.faq}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
