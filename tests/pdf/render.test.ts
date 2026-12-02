import { describe, expect, it } from "vitest";
import { extractText, getDocumentProxy } from "unpdf";
import { renderResumePdf } from "@/lib/pdf/render";
import { sampleResume } from "@/lib/resume/sample";
import { ResumeSchema } from "@/lib/resume/schema";

async function textOf(bytes: Uint8Array) {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return { text, pages: pdf.numPages };
}

describe("renderResumePdf", () => {
  it("renders sample", async () => {
    const bytes = await renderResumePdf(sampleResume, "es");
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("%PDF");
    expect(bytes.length).toBeGreaterThan(5000);
  });

  it("renders unicode", async () => {
    const r = structuredClone(sampleResume);
    r.basics.name = "Zoë Ñañez 李";
    r.experience[0].bullets[0].text = "“Lideré” equipo • 50% 🚀 — ‘ok’";
    const bytes = await renderResumePdf(r, "es");
    const { text } = await textOf(bytes);
    expect(text).toContain("Ñañez");
    expect(text).not.toContain("🚀");
  });

  it("extracts as text in both languages", async () => {
    const es = await textOf(await renderResumePdf(sampleResume, "es"));
    expect(es.text).toContain("Banco Andino");
    expect(es.text).toContain("EXPERIENCIA");
    expect(es.pages).toBe(1);
    const en = await textOf(await renderResumePdf(sampleResume, "en"));
    expect(en.text).toContain("EXPERIENCE");
  });

  it("omits empty sections", async () => {
    const { text } = await textOf(await renderResumePdf(sampleResume, "es"));
    expect(text).not.toContain("PROYECTOS");
    expect(text).not.toContain("CERTIFICACIONES");
  });

  it("renders an empty resume without throwing", async () => {
    const bytes = await renderResumePdf(ResumeSchema.parse({}), "es");
    expect(bytes.length).toBeGreaterThan(500);
  });
});
