import { z } from "zod";

const str = (max: number) => z.string().trim().max(max).default("");

export const LangSchema = z.enum(["es", "en"]);
export type Lang = z.infer<typeof LangSchema>;

export const BulletSchema = z.object({ id: z.string().min(1).max(64), text: z.string().trim().max(400) });

const bullets = z.array(BulletSchema).max(12).default([]);

export const ExperienceSchema = z.object({
  id: z.string().min(1).max(64),
  company: str(160),
  role: str(160),
  location: str(120),
  start: str(40),
  end: str(40),
  bullets,
});

export const EducationSchema = z.object({
  id: z.string().min(1).max(64),
  institution: str(160),
  degree: str(160),
  location: str(120),
  start: str(40),
  end: str(40),
  details: str(400),
});

export const ProjectSchema = z.object({
  id: z.string().min(1).max(64),
  name: str(160),
  date: str(40),
  bullets,
});

export const BasicsSchema = z.object({
  name: str(120),
  email: str(160),
  phone: str(60),
  location: str(120),
  linkedin: str(200),
  website: str(200),
});

const list = (maxItems: number) => z.array(z.string().trim().min(1).max(120)).max(maxItems).default([]);

export const ResumeSchema = z.object({
  basics: BasicsSchema.default(() => BasicsSchema.parse({})),
  experience: z.array(ExperienceSchema).max(15).default([]),
  education: z.array(EducationSchema).max(8).default([]),
  projects: z.array(ProjectSchema).max(8).default([]),
  skills: list(40),
  languages: list(10),
  certifications: list(20),
});

export type Bullet = z.infer<typeof BulletSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type Education = z.infer<typeof EducationSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Resume = z.infer<typeof ResumeSchema>;

export function emptyResume(): Resume {
  return ResumeSchema.parse({});
}

export const SECTION_TITLES = {
  es: {
    experience: "Experiencia",
    education: "Educación",
    projects: "Proyectos",
    skills: "Habilidades",
    languages: "Idiomas",
    certifications: "Certificaciones",
    skillsAndLanguages: "Habilidades e idiomas",
  },
  en: {
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    skills: "Skills",
    languages: "Languages",
    certifications: "Certifications",
    skillsAndLanguages: "Skills & Languages",
  },
} as const satisfies Record<Lang, Record<string, string>>;
