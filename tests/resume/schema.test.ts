import { describe, expect, it } from "vitest";
import { ResumeSchema, emptyResume, SECTION_TITLES } from "@/lib/resume/schema";
import { sampleResume } from "@/lib/resume/sample";

describe("ResumeSchema", () => {
  it("parses the sample resume", () => {
    expect(ResumeSchema.parse(sampleResume).basics.name).toBe("Ana Lucía Torres Ramírez");
  });
  it("trims strings and fills defaults", () => {
    const r = ResumeSchema.parse({ basics: { name: "  Ana " } });
    expect(r.basics.name).toBe("Ana");
    expect(r.basics.email).toBe("");
    expect(r.experience).toEqual([]);
    expect(r.skills).toEqual([]);
  });
  it("rejects a bullet longer than 400 characters", () => {
    const bad = structuredClone(sampleResume);
    bad.experience[0].bullets[0].text = "a".repeat(401);
    expect(ResumeSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects more than 12 bullets in one entry", () => {
    const bad = structuredClone(sampleResume);
    bad.experience[0].bullets = Array.from({ length: 13 }, (_, i) => ({ id: String(i), text: "x" }));
    expect(ResumeSchema.safeParse(bad).success).toBe(false);
  });
  it("emptyResume parses", () => {
    expect(ResumeSchema.safeParse(emptyResume()).success).toBe(true);
  });
  it("has Spanish and English section titles", () => {
    expect(SECTION_TITLES.es.experience).toBe("Experiencia");
    expect(SECTION_TITLES.en.skillsAndLanguages).toBe("Skills & Languages");
  });
});
