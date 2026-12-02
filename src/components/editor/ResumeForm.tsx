"use client";

import type { Education, Experience, Lang, Project, Resume } from "@/lib/resume/schema";
import { BulletEditor } from "./BulletEditor";
import { ListField } from "./ListField";
import styles from "./Editor.module.css";

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `id-${Date.now()}-${Math.random()}`);

type Props = { resume: Resume; lang: Lang; onChange: (r: Resume) => void; onToast: (m: string) => void };

function Field({ label, value, onChange, type = "text", max }: { label: string; value: string; onChange: (v: string) => void; type?: string; max: number }) {
  return (
    <div>
      <label>{label}</label>
      <input type={type} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function replaceAt<T>(list: T[], index: number, item: T) {
  return list.map((v, i) => (i === index ? item : v));
}

export function ResumeForm({ resume, lang, onChange, onToast }: Props) {
  const b = resume.basics;
  const setBasics = (patch: Partial<Resume["basics"]>) => onChange({ ...resume, basics: { ...b, ...patch } });
  const setExp = (i: number, e: Experience) => onChange({ ...resume, experience: replaceAt(resume.experience, i, e) });
  const setEdu = (i: number, e: Education) => onChange({ ...resume, education: replaceAt(resume.education, i, e) });
  const setProj = (i: number, p: Project) => onChange({ ...resume, projects: replaceAt(resume.projects, i, p) });

  return (
    <div className={`card ${styles.form}`}>
      <h4>Datos personales</h4>
      <Field label="Nombre completo" value={b.name} max={120} onChange={(name) => setBasics({ name })} />
      <div className="row2">
        <Field label="Correo" type="email" value={b.email} max={160} onChange={(email) => setBasics({ email })} />
        <Field label="Teléfono" type="tel" value={b.phone} max={60} onChange={(phone) => setBasics({ phone })} />
      </div>
      <div className="row2">
        <Field label="Ciudad" value={b.location} max={120} onChange={(location) => setBasics({ location })} />
        <Field label="LinkedIn" value={b.linkedin} max={200} onChange={(linkedin) => setBasics({ linkedin })} />
      </div>

      <h4>Experiencia</h4>
      {resume.experience.map((e, i) => (
        <div key={e.id} className={styles.entry}>
          <div className="row2">
            <Field label="Empresa" value={e.company} max={160} onChange={(company) => setExp(i, { ...e, company })} />
            <Field label="Cargo" value={e.role} max={160} onChange={(role) => setExp(i, { ...e, role })} />
          </div>
          <div className={styles.row3}>
            <Field label="Lugar" value={e.location} max={120} onChange={(location) => setExp(i, { ...e, location })} />
            <Field label="Inicio" value={e.start} max={40} onChange={(start) => setExp(i, { ...e, start })} />
            <Field label="Fin" value={e.end} max={40} onChange={(end) => setExp(i, { ...e, end })} />
          </div>
          <label>Logros y responsabilidades</label>
          {e.bullets.map((bl, j) => (
            <BulletEditor
              key={bl.id}
              value={bl.text}
              lang={lang}
              onToast={onToast}
              onChange={(text) => setExp(i, { ...e, bullets: replaceAt(e.bullets, j, { ...bl, text }) })}
              onRemove={() => setExp(i, { ...e, bullets: e.bullets.filter((_, k) => k !== j) })}
            />
          ))}
          <div className={styles.entryActions}>
            {e.bullets.length < 12 && (
              <button type="button" className="linkbtn" onClick={() => setExp(i, { ...e, bullets: [...e.bullets, { id: newId(), text: "" }] })}>+ Agregar viñeta</button>
            )}
            <button type="button" className={styles.danger} onClick={() => onChange({ ...resume, experience: resume.experience.filter((_, k) => k !== i) })}>Eliminar experiencia</button>
          </div>
        </div>
      ))}
      {resume.experience.length < 15 && (
        <button type="button" className="linkbtn" onClick={() => onChange({ ...resume, experience: [...resume.experience, { id: newId(), company: "", role: "", location: "", start: "", end: "", bullets: [{ id: newId(), text: "" }] }] })}>+ Agregar experiencia</button>
      )}

      <h4>Proyectos <span className="hint">(opcional)</span></h4>
      {resume.projects.map((p, i) => (
        <div key={p.id} className={styles.entry}>
          <div className="row2">
            <Field label="Proyecto" value={p.name} max={160} onChange={(name) => setProj(i, { ...p, name })} />
            <Field label="Fecha" value={p.date} max={40} onChange={(date) => setProj(i, { ...p, date })} />
          </div>
          {p.bullets.map((bl, j) => (
            <BulletEditor
              key={bl.id}
              value={bl.text}
              lang={lang}
              onToast={onToast}
              onChange={(text) => setProj(i, { ...p, bullets: replaceAt(p.bullets, j, { ...bl, text }) })}
              onRemove={() => setProj(i, { ...p, bullets: p.bullets.filter((_, k) => k !== j) })}
            />
          ))}
          <div className={styles.entryActions}>
            {p.bullets.length < 12 && (
              <button type="button" className="linkbtn" onClick={() => setProj(i, { ...p, bullets: [...p.bullets, { id: newId(), text: "" }] })}>+ Agregar viñeta</button>
            )}
            <button type="button" className={styles.danger} onClick={() => onChange({ ...resume, projects: resume.projects.filter((_, k) => k !== i) })}>Eliminar proyecto</button>
          </div>
        </div>
      ))}
      {resume.projects.length < 8 && (
        <button type="button" className="linkbtn" onClick={() => onChange({ ...resume, projects: [...resume.projects, { id: newId(), name: "", date: "", bullets: [{ id: newId(), text: "" }] }] })}>+ Agregar proyecto</button>
      )}

      <h4>Educación</h4>
      {resume.education.map((e, i) => (
        <div key={e.id} className={styles.entry}>
          <Field label="Institución" value={e.institution} max={160} onChange={(institution) => setEdu(i, { ...e, institution })} />
          <div className="row2">
            <Field label="Título o carrera" value={e.degree} max={160} onChange={(degree) => setEdu(i, { ...e, degree })} />
            <Field label="Lugar" value={e.location} max={120} onChange={(location) => setEdu(i, { ...e, location })} />
          </div>
          <div className="row2">
            <Field label="Inicio" value={e.start} max={40} onChange={(start) => setEdu(i, { ...e, start })} />
            <Field label="Fin" value={e.end} max={40} onChange={(end) => setEdu(i, { ...e, end })} />
          </div>
          <div className={styles.entryActions}>
            <span />
            <button type="button" className={styles.danger} onClick={() => onChange({ ...resume, education: resume.education.filter((_, k) => k !== i) })}>Eliminar educación</button>
          </div>
        </div>
      ))}
      {resume.education.length < 8 && (
        <button type="button" className="linkbtn" onClick={() => onChange({ ...resume, education: [...resume.education, { id: newId(), institution: "", degree: "", location: "", start: "", end: "", details: "" }] })}>+ Agregar educación</button>
      )}

      <h4>Habilidades, idiomas y certificaciones</h4>
      <ListField label="Habilidades (separadas por coma)" value={resume.skills} placeholder="SQL, Excel avanzado, Scrum" onChange={(skills) => onChange({ ...resume, skills: skills.slice(0, 40) })} />
      <ListField label="Idiomas" value={resume.languages} placeholder="Español (nativo), Inglés (B2)" onChange={(languages) => onChange({ ...resume, languages: languages.slice(0, 10) })} />
      <ListField label="Certificaciones" value={resume.certifications} placeholder="Scrum Master, Google Analytics" onChange={(certifications) => onChange({ ...resume, certifications: certifications.slice(0, 20) })} />
    </div>
  );
}
