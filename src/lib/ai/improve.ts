import { z } from "zod";
import type { Lang } from "../resume/schema";
import { AIUnavailable, generateJson } from "./gemini";
import { introducesNewFacts } from "./guard";

export type ImproveResult =
  | { status: "improved"; text: string; askForMetric: boolean }
  | { status: "unchanged"; reason: "guard" | "ai_unavailable" };

const Output = z.object({ text: z.string().trim().min(1).max(400), askForMetric: z.boolean() });

const SYSTEM = (lang: Lang) => `Mejoras viñetas de CV. Reescribe la viñeta como: verbo de acción en pasado + qué se hizo + resultado.
Reglas estrictas:
- Usa SOLO los hechos de la viñeta original. No agregues cifras, porcentajes, fechas, empresas, herramientas ni nombres.
- Máximo 220 caracteres, una sola oración, sin primera persona ("yo", "mi").
- Escribe en ${lang === "es" ? "español" : "inglés"}.
- askForMetric = true si la viñeta no contiene ningún resultado medible.
Devuelve JSON: {"text": "...", "askForMetric": true|false}`;

function mockImprove(text: string) {
  const t = text.trim();
  const fixed = t.charAt(0).toUpperCase() + t.slice(1);
  return { text: /[.!?]$/.test(fixed) ? fixed : `${fixed}.`, askForMetric: !/\d/.test(t) };
}

export type ImproveDeps = { generateJson: typeof generateJson };

export async function improveBullet(text: string, lang: Lang, deps: ImproveDeps = { generateJson }): Promise<ImproveResult> {
  let output: z.infer<typeof Output>;
  try {
    output = await deps.generateJson({ system: SYSTEM(lang), parts: [{ text }], schema: Output, mock: () => mockImprove(text) });
  } catch (error) {
    if (error instanceof AIUnavailable) return { status: "unchanged", reason: "ai_unavailable" };
    return { status: "unchanged", reason: "guard" };
  }
  if (introducesNewFacts(text, output.text)) return { status: "unchanged", reason: "guard" };
  return { status: "improved", text: output.text, askForMetric: output.askForMetric };
}
