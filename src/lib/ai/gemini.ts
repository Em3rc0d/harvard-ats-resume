import type { z } from "zod";
import { requireEnv, servicesMode } from "../env";

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

/** The AI service could not be reached or kept failing. */
export class AIUnavailable extends Error {}
/** The AI answered, but not with data matching the expected shape. */
export class ModelOutputInvalid extends Error {}

const MODEL = "gemini-2.5-flash";
/** Total time for all attempts; kept under the routes' maxDuration so the function is never killed mid-call. */
const DEFAULT_BUDGET_MS = 25_000;
const MIN_RETRY_MS = 5_000;

type Input<T> = { system: string; parts: GeminiPart[]; schema: z.ZodType<T>; mock: () => T; budgetMs?: number };

async function callOnce<T>(input: Input<T>, timeoutMs: number): Promise<T> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": requireEnv("GEMINI_API_KEY") },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ role: "user", parts: input.parts }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new AIUnavailable(error instanceof Error ? error.message : "fetch failed");
  }
  if (!res.ok) {
    if (res.status >= 500 || res.status === 429) throw new AIUnavailable(`gemini ${res.status}`);
    throw new AIUnavailable(`gemini rejected request ${res.status}`);
  }
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ModelOutputInvalid("not json");
  }
  const parsed = input.schema.safeParse(json);
  if (!parsed.success) throw new ModelOutputInvalid(parsed.error.message);
  return parsed.data;
}

export async function generateJson<T>(input: Input<T>): Promise<T> {
  if (servicesMode() === "mock") return input.schema.parse(input.mock());
  const deadline = Date.now() + (input.budgetMs ?? DEFAULT_BUDGET_MS);
  try {
    return await callOnce(input, deadline - Date.now());
  } catch (error) {
    if (!(error instanceof AIUnavailable || error instanceof ModelOutputInvalid)) throw error;
    const remaining = deadline - Date.now();
    if (remaining < MIN_RETRY_MS) throw error;
    return await callOnce(input, remaining);
  }
}
