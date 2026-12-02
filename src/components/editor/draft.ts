import { z } from "zod";
import type { Diagnosis } from "@/lib/diagnosis/diagnose";
import { LangSchema, ResumeSchema, type Lang, type Resume } from "@/lib/resume/schema";

export const DRAFT_KEY = "cvengine.draft.v1";

export type Draft = { resume: Resume; lang: Lang; diagnosis: Diagnosis | null };

const CriterionSchema = z.object({
  id: z.string(), label: z.string(), score: z.number(), max: z.number(),
  status: z.enum(["ok", "warn", "bad"]), tip: z.string(),
});
const DiagnosisSchema = z.object({ score: z.number(), criteria: z.array(CriterionSchema), topIssues: z.array(CriterionSchema) });

const DraftSchema = z.object({ resume: ResumeSchema, lang: LangSchema });

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const json = JSON.parse(raw);
    const parsed = DraftSchema.safeParse(json);
    if (!parsed.success) return null;
    // A bad diagnosis (old format, partial write) must not cost the user their CV.
    const diagnosis = DiagnosisSchema.safeParse(json?.diagnosis);
    return { ...parsed.data, diagnosis: diagnosis.success ? (diagnosis.data as Diagnosis) : null };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Private mode or full storage: the editor keeps working without autosave.
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}
