import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { DocumentMeta } from "../diagnosis/diagnose";
import { PDF_MIME, type Upload } from "../files/readUpload";
import { sampleResume } from "../resume/sample";
import { ResumeSchema, type Resume } from "../resume/schema";
import { AIUnavailable, generateJson, type GeminiPart } from "./gemini";

export class ExtractionFailed extends Error {}

export type ExtractResult = { resume: Resume; meta: DocumentMeta };

export const LAYOUT_ISSUES = ["tablas", "dos columnas", "texto en imágenes", "encabezado/pie con datos"] as const;

const ModelOutput = z.object({
  resume: z.record(z.string(), z.unknown()),
  layoutIssues: z.array(z.string()).default([]),
  spellingIssues: z.number().int().min(0).max(50).default(0),
});

const SYSTEM = `Eres un extractor de CVs. Devuelve SOLO JSON con esta forma:
{"resume":{"basics":{"name","email","phone","location","linkedin","website"},
"experience":[{"company","role","location","start","end","bullets":["..."]}],
"education":[{"institution","degree","location","start","end","details"}],
"projects":[{"name","date","bullets":["..."]}],
"skills":["..."],"languages":["..."],"certifications":["..."]},
"layoutIssues":[...],"spellingIssues":0}
Reglas:
- Copia los datos tal como aparecen, en su idioma original. NUNCA inventes, completes ni estimes nada.
- Si un dato no está, usa "". Fechas como aparecen (p. ej. "Mar 2022", "Actualidad").
- Experiencia y educación en el orden en que aparecen en el documento.
- layoutIssues: solo valores de esta lista que realmente veas: ${LAYOUT_ISSUES.map((v) => `"${v}"`).join(", ")}.
- spellingIssues: número de errores ortográficos evidentes.`;

const asText = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function bulletsOf(v: unknown) {
  return asArray(v)
    .map((b) => asText(typeof b === "string" ? b : asRecord(b).text, 400))
    .filter(Boolean)
    .slice(0, 12)
    .map((text) => ({ id: randomUUID(), text }));
}

function stringList(v: unknown, max: number) {
  return asArray(v).map((s) => asText(s, 120)).filter(Boolean).slice(0, max);
}

/** Turns loosely shaped model output into a valid Resume with fresh ids, truncating anything over the limits. */
export function normalizeResume(raw: Record<string, unknown>): Resume {
  const basics = asRecord(raw.basics);
  return ResumeSchema.parse({
    basics: {
      name: asText(basics.name, 120), email: asText(basics.email, 160), phone: asText(basics.phone, 60),
      location: asText(basics.location, 120), linkedin: asText(basics.linkedin, 200), website: asText(basics.website, 200),
    },
    experience: asArray(raw.experience).slice(0, 15).map((e) => {
      const r = asRecord(e);
      return { id: randomUUID(), company: asText(r.company, 160), role: asText(r.role, 160), location: asText(r.location, 120),
        start: asText(r.start, 40), end: asText(r.end, 40), bullets: bulletsOf(r.bullets) };
    }),
    education: asArray(raw.education).slice(0, 8).map((e) => {
      const r = asRecord(e);
      return { id: randomUUID(), institution: asText(r.institution, 160), degree: asText(r.degree, 160), location: asText(r.location, 120),
        start: asText(r.start, 40), end: asText(r.end, 40), details: asText(r.details, 400) };
    }),
    projects: asArray(raw.projects).slice(0, 8).map((p) => {
      const r = asRecord(p);
      return { id: randomUUID(), name: asText(r.name, 160), date: asText(r.date, 40), bullets: bulletsOf(r.bullets) };
    }),
    skills: stringList(raw.skills, 40),
    languages: stringList(raw.languages, 10),
    certifications: stringList(raw.certifications, 20),
  });
}

function toModelShape(resume: Resume) {
  const strip = <T extends { id: string }>(items: T[]) => items.map(({ id: _id, ...rest }) => rest);
  return {
    ...resume,
    experience: strip(resume.experience).map((e) => ({ ...e, bullets: e.bullets.map((b) => b.text) })),
    education: strip(resume.education),
    projects: strip(resume.projects).map((p) => ({ ...p, bullets: p.bullets.map((b) => b.text) })),
  };
}

export type ExtractDeps = { generateJson: typeof generateJson };

export async function extractResume(upload: Upload, deps: ExtractDeps = { generateJson }): Promise<ExtractResult> {
  const parts: GeminiPart[] = upload.mime === PDF_MIME
    ? [{ inlineData: { mimeType: PDF_MIME, data: Buffer.from(upload.bytes).toString("base64") } }, { text: "Extrae este CV." }]
    : [{ text: `Extrae este CV:\n\n${upload.text.slice(0, 30_000)}` }];

  let output: z.infer<typeof ModelOutput>;
  try {
    output = await deps.generateJson({
      system: SYSTEM,
      parts,
      schema: ModelOutput,
      mock: () => ({ resume: toModelShape(sampleResume), layoutIssues: [], spellingIssues: 1 }),
    });
  } catch (error) {
    if (error instanceof AIUnavailable) throw error;
    throw new ExtractionFailed(error instanceof Error ? error.message : "extraction failed");
  }

  const resume = normalizeResume(output.resume);
  if (!resume.basics.name && resume.experience.length === 0 && resume.education.length === 0) {
    throw new ExtractionFailed("nothing extracted");
  }
  const allowed = new Set<string>(LAYOUT_ISSUES);
  return {
    resume,
    meta: {
      pageCount: upload.pageCount,
      hasSelectableText: upload.text.trim().length >= 200,
      layoutIssues: [...new Set(output.layoutIssues.filter((i) => allowed.has(i)))],
      spellingIssues: output.spellingIssues,
    },
  };
}
