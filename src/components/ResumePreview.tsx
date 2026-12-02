import { SECTION_TITLES, type Bullet, type Lang, type Resume } from "@/lib/resume/schema";

const range = (a: string, b: string) => [a, b].filter((v) => v.trim()).join(" – ");

function Bullets({ items }: { items: Bullet[] }) {
  const visible = items.filter((b) => b.text.trim());
  if (!visible.length) return null;
  return <ul>{visible.map((b) => <li key={b.id}>{b.text}</li>)}</ul>;
}

function Line({ left, right, kind }: { left: string; right: string; kind: "b" | "i" }) {
  if (!left.trim() && !right.trim()) return null;
  const Tag = kind;
  return <div className="ln"><Tag>{left}</Tag><Tag>{right}</Tag></div>;
}

/** HTML twin of the PDF layout in lib/pdf/HarvardDocument.tsx: same sections, same order. */
export function ResumePreview({ resume, lang }: { resume: Resume; lang: Lang }) {
  const t = SECTION_TITLES[lang];
  const b = resume.basics;
  const contact = [b.location, b.phone, b.email, b.linkedin, b.website].filter((v) => v.trim());
  const hasAnything = b.name.trim() || resume.experience.length || resume.education.length || resume.skills.length;

  if (!hasAnything) return <div className="cv"><p className="empty">Tu CV aparecerá aquí mientras escribes.</p></div>;

  const skillsTitle = resume.skills.length && resume.languages.length ? t.skillsAndLanguages : resume.skills.length ? t.skills : t.languages;

  return (
    <div className="cv">
      {b.name.trim() && <p className="nm">{b.name}</p>}
      {contact.length > 0 && <p className="ct">{contact.join("  ·  ")}</p>}
      {resume.experience.length > 0 && (
        <>
          <div className="sh">{t.experience}</div>
          {resume.experience.map((e) => (
            <div key={e.id}>
              <Line left={e.company} right={e.location} kind="b" />
              <Line left={e.role} right={range(e.start, e.end)} kind="i" />
              <Bullets items={e.bullets} />
            </div>
          ))}
        </>
      )}
      {resume.projects.length > 0 && (
        <>
          <div className="sh">{t.projects}</div>
          {resume.projects.map((p) => (
            <div key={p.id}>
              <Line left={p.name} right={p.date} kind="b" />
              <Bullets items={p.bullets} />
            </div>
          ))}
        </>
      )}
      {resume.education.length > 0 && (
        <>
          <div className="sh">{t.education}</div>
          {resume.education.map((e) => (
            <div key={e.id}>
              <Line left={e.institution} right={e.location || range(e.start, e.end)} kind="b" />
              <Line left={e.degree} right={e.location ? range(e.start, e.end) : ""} kind="i" />
              {e.details.trim() && <p>{e.details}</p>}
            </div>
          ))}
        </>
      )}
      {resume.certifications.length > 0 && (
        <>
          <div className="sh">{t.certifications}</div>
          <p>{resume.certifications.join(", ")}</p>
        </>
      )}
      {(resume.skills.length > 0 || resume.languages.length > 0) && (
        <>
          <div className="sh">{skillsTitle}</div>
          {resume.skills.length > 0 && <p><b>{t.skills}:</b> {resume.skills.join(", ")}</p>}
          {resume.languages.length > 0 && <p><b>{t.languages}:</b> {resume.languages.join(", ")}</p>}
        </>
      )}
    </div>
  );
}
