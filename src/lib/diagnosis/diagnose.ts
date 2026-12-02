import type { Resume } from "../resume/schema";
import { ACTION_VERBS_EN, ACTION_VERBS_ES } from "./verbs";

export type DocumentMeta = { pageCount: number; hasSelectableText: boolean; layoutIssues: string[]; spellingIssues: number };
export type CriterionId = "contact" | "sections" | "actionVerbs" | "metrics" | "length" | "dates" | "ats" | "writing";
export type Criterion = { id: CriterionId; label: string; score: number; max: number; status: "ok" | "warn" | "bad"; tip: string };
export type Diagnosis = { score: number; criteria: Criterion[]; topIssues: Criterion[] };

const CURRENT = /^(actualidad|presente|present|actual|hoy|current|now)$/i;

const stripAccents = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "");

function allBullets(r: Resume): string[] {
  return [...r.experience, ...r.projects].flatMap((e) => e.bullets.map((b) => b.text.trim())).filter(Boolean);
}

export function startsWithActionVerb(text: string): boolean {
  const raw = text.trim().split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "") ?? "";
  if (!raw) return false;
  const lower = raw.toLowerCase();
  const plain = stripAccents(lower);
  if (ACTION_VERBS_ES.has(plain) || ACTION_VERBS_EN.has(plain)) return true;
  if (lower.length > 3 && (lower.endsWith("é") || lower.endsWith("ó"))) return true;
  return lower.length > 4 && lower.endsWith("ed");
}

function yearOf(value: string, now: Date): number | null {
  if (CURRENT.test(value.trim())) return now.getFullYear();
  const years = value.match(/\d{4}/g);
  return years ? Number(years[years.length - 1]) : null;
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
const ratio = (n: number, d: number) => (d === 0 ? 0 : n / d);

type Draft = Omit<Criterion, "status">;

export function diagnose(resume: Resume, meta: DocumentMeta, now: Date = new Date()): Diagnosis {
  const b = resume.basics;
  const bullets = allBullets(resume);
  const missingContact = [b.email, b.phone, b.location, b.linkedin].filter((v) => !v.trim()).length;
  const missingSections = [resume.experience.length, resume.education.length, resume.skills.length].filter((n) => n === 0).length;
  const verbRatio = ratio(bullets.filter(startsWithActionVerb).length, bullets.length);
  const metricRatio = ratio(bullets.filter((t) => /\d/.test(t)).length, bullets.length);

  let length = 0;
  if (meta.pageCount <= 1) length = 10;
  else if (meta.pageCount === 2) length = resume.experience.length >= 4 ? 10 : 5;

  const dated = [...resume.experience, ...resume.education];
  let dates = 0;
  if (dated.length > 0) {
    dates = 10 - 2 * dated.filter((e) => !e.start.trim() || !e.end.trim()).length;
    for (let i = 1; i < resume.experience.length; i++) {
      const prev = yearOf(resume.experience[i - 1].end || resume.experience[i - 1].start, now);
      const cur = yearOf(resume.experience[i].end || resume.experience[i].start, now);
      if (prev !== null && cur !== null && cur > prev) dates -= 2;
    }
  }

  let writing = 0;
  if (bullets.length > 0) {
    const firstPerson = bullets.filter((t) => /(^|[^\p{L}])(yo|mi|mis|me|i|my)(?=[^\p{L}]|$)/iu.test(t)).length;
    const tooLong = bullets.filter((t) => t.length > 220).length;
    writing = 10 - 2 * firstPerson - tooLong - meta.spellingIssues;
  }

  const drafts: Draft[] = [
    { id: "contact", label: "Datos de contacto", max: 10, score: clamp(10 - 2.5 * missingContact, 10),
      tip: "Incluye correo, teléfono, ciudad y tu LinkedIn en la primera línea." },
    { id: "sections", label: "Secciones esenciales", max: 10, score: clamp(10 - 4 * missingSections, 10),
      tip: "Todo CV necesita Experiencia, Educación y Habilidades." },
    { id: "actionVerbs", label: "Verbos de acción", max: 15, score: clamp(15 * verbRatio, 15),
      tip: "Empieza cada viñeta con un verbo en pasado: Lideré, Implementé, Reduje…" },
    { id: "metrics", label: "Resultados medibles", max: 20, score: clamp(20 * Math.min(1, metricRatio / 0.4), 20),
      tip: "Agrega cifras: cuántos, cuánto %, cuánto tiempo o dinero ahorraste." },
    { id: "length", label: "Extensión", max: 10, score: length,
      tip: "Con menos de 10 años de experiencia, tu CV debe caber en 1 página." },
    { id: "dates", label: "Fechas", max: 10, score: clamp(dates, 10),
      tip: "Pon inicio y fin en cada puesto, del más reciente al más antiguo." },
    { id: "ats", label: "Lectura por ATS", max: 15, score: meta.hasSelectableText ? clamp(15 - 5 * meta.layoutIssues.length, 15) : 0,
      tip: "Evita tablas, columnas y texto dentro de imágenes: los ATS no los leen bien." },
    { id: "writing", label: "Redacción", max: 10, score: clamp(writing, 10),
      tip: "Sin «yo» ni «mi», viñetas de máximo 2 líneas y sin errores ortográficos." },
  ];

  const criteria: Criterion[] = drafts.map((d) => ({
    ...d,
    score: Math.round(d.score * 10) / 10,
    status: d.score >= 0.8 * d.max ? "ok" : d.score >= 0.5 * d.max ? "warn" : "bad",
  }));

  const topIssues = criteria
    .filter((c) => c.status !== "ok")
    .sort((a, b) => (b.max - b.score) - (a.max - a.score))
    .slice(0, 3);

  return { score: Math.round(criteria.reduce((sum, c) => sum + c.score, 0)), criteria, topIssues };
}
