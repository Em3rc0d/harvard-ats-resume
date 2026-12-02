import { describe, expect, it } from "vitest";
import { diagnose, type DocumentMeta } from "@/lib/diagnosis/diagnose";
import { ResumeSchema, type Resume } from "@/lib/resume/schema";

const cleanMeta: DocumentMeta = { pageCount: 1, hasSelectableText: true, layoutIssues: [], spellingIssues: 0 };

function perfect(): Resume {
  return ResumeSchema.parse({
    basics: { name: "Ana", email: "a@b.com", phone: "999", location: "Lima", linkedin: "in/ana" },
    experience: [
      { id: "1", company: "A", role: "R", start: "2022", end: "Actualidad", bullets: [{ id: "a", text: "Lideré un equipo de 5 personas logrando 30% más ventas." }] },
      { id: "2", company: "B", role: "R", start: "2019", end: "2021", bullets: [{ id: "b", text: "Reduje costos en 20% automatizando reportes." }] },
    ],
    education: [{ id: "e", institution: "UNI", degree: "Sistemas", start: "2014", end: "2018" }],
    skills: ["SQL"],
  });
}

const crit = (r: Resume, m: DocumentMeta, id: string) => diagnose(r, m).criteria.find((c) => c.id === id)!;

describe("diagnose", () => {
  it("scores a perfect resume 100 with no issues", () => {
    const d = diagnose(perfect(), cleanMeta);
    expect(d.score).toBe(100);
    expect(d.topIssues).toHaveLength(0);
    expect(d.criteria).toHaveLength(8);
  });

  it("subtracts 2.5 per missing contact field", () => {
    const r = perfect();
    r.basics.linkedin = "";
    r.basics.phone = "";
    expect(crit(r, cleanMeta, "contact").score).toBe(5);
  });

  it("scores metrics against a 40% target", () => {
    const r = perfect();
    r.experience[0].bullets = [
      { id: "1", text: "Lideré 3 proyectos" }, { id: "2", text: "Gestioné 2 equipos" },
      { id: "3", text: "Coordiné reuniones" }, { id: "4", text: "Organicé eventos" },
    ];
    r.experience[1].bullets = [];
    expect(crit(r, cleanMeta, "metrics").score).toBe(20);
    r.experience[0].bullets.push({ id: "5", text: "Apoyé al área" });
    r.experience[0].bullets[1].text = "Gestioné equipos";
    expect(crit(r, cleanMeta, "metrics").score).toBe(10);
  });

  it("detects action verbs including preterite endings and the list", () => {
    const r = perfect();
    r.experience[0].bullets = [{ id: "1", text: "Responsable de ventas" }, { id: "2", text: "desarrollé una API" }];
    r.experience[1].bullets = [];
    expect(crit(r, cleanMeta, "actionVerbs").score).toBe(7.5);
  });

  it("gives ats 0 for image-only documents and lists it as a top issue", () => {
    const d = diagnose(perfect(), { ...cleanMeta, hasSelectableText: false });
    expect(d.criteria.find((c) => c.id === "ats")!.score).toBe(0);
    expect(d.topIssues.map((c) => c.id)).toContain("ats");
  });

  it("subtracts 5 per layout issue", () => {
    expect(crit(perfect(), { ...cleanMeta, layoutIssues: ["tablas", "dos columnas"] }, "ats").score).toBe(5);
  });

  it("scores length by pages", () => {
    expect(crit(perfect(), { ...cleanMeta, pageCount: 2 }, "length").score).toBe(5);
    expect(crit(perfect(), { ...cleanMeta, pageCount: 3 }, "length").score).toBe(0);
  });

  it("penalizes non reverse-chronological dates", () => {
    const r = perfect();
    r.experience = [
      { ...r.experience[1], start: "2019", end: "2020" },
      { ...r.experience[0], start: "2021", end: "Actualidad" },
    ];
    expect(crit(r, cleanMeta, "dates").score).toBe(8);
  });

  it("penalizes missing dates", () => {
    const r = perfect();
    r.experience[0].end = "";
    expect(crit(r, cleanMeta, "dates").score).toBe(8);
  });

  it("penalizes first person, long bullets and spelling", () => {
    const r = perfect();
    r.experience[0].bullets[0].text = "Yo lideré mi equipo con 5 personas";
    r.experience[1].bullets[0].text = "Reduje costos 20% " + "x".repeat(220);
    expect(crit(r, { ...cleanMeta, spellingIssues: 2 }, "writing").score).toBe(5);
  });

  it("handles an empty resume without throwing", () => {
    const d = diagnose(ResumeSchema.parse({}), cleanMeta);
    expect(d.score).toBeLessThanOrEqual(25);
    expect(d.topIssues).toHaveLength(3);
  });

  it("sets status by percentage of max", () => {
    const r = perfect();
    r.basics.linkedin = "";
    r.basics.phone = "";
    expect(crit(r, cleanMeta, "contact").status).toBe("warn");
    r.basics.email = "";
    expect(crit(r, cleanMeta, "contact").status).toBe("bad");
  });
});
