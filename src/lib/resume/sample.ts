import type { Resume } from "./schema";

export const sampleResume: Resume = {
  basics: {
    name: "Ana Lucía Torres Ramírez",
    email: "ana.torres@correo.com",
    phone: "+51 987 654 321",
    location: "Lima, Perú",
    linkedin: "linkedin.com/in/anatorres",
    website: "",
  },
  experience: [
    {
      id: "exp-1",
      company: "Banco Andino",
      role: "Analista de Datos",
      location: "Lima",
      start: "Mar 2022",
      end: "Actualidad",
      bullets: [
        { id: "b-1", text: "Automaticé reportes semanales de riesgo crediticio con Python, reduciendo de 6 a 1 hora el tiempo de preparación." },
        { id: "b-2", text: "hacía dashboards en power bi para el área comercial" },
      ],
    },
    {
      id: "exp-2",
      company: "Retail Perú S.A.C.",
      role: "Practicante de Sistemas",
      location: "Lima",
      start: "Ene 2021",
      end: "Feb 2022",
      bullets: [
        { id: "b-3", text: "Apoyé en la migración de la base de datos de inventario a SQL Server." },
        { id: "b-4", text: "Atendí incidencias de soporte para 3 tiendas." },
      ],
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Universidad Nacional de Ingeniería",
      degree: "Ingeniería de Sistemas",
      location: "Lima",
      start: "2016",
      end: "2021",
      details: "",
    },
  ],
  projects: [],
  skills: ["SQL", "Python", "Power BI", "Excel avanzado", "Scrum"],
  languages: ["Español (nativo)", "Inglés (B2)"],
  certifications: [],
};
