import { z } from "zod";
import type { Diagnosis } from "@/lib/diagnosis/diagnose";
import { LangSchema, ResumeSchema, type Lang, type Resume } from "@/lib/resume/schema";

export const DRAFT_KEY = "cvengine.draft.v1";

export type Draft = { resume: Resume; lang: Lang; diagnosis: Diagnosis | null };

const DraftSchema = z.object({
  resume: ResumeSchema,
  lang: LangSchema,
  diagnosis: z.custom<Diagnosis>((v) => v !== undefined).nullable().default(null),
});

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = DraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as Draft) : null;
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
