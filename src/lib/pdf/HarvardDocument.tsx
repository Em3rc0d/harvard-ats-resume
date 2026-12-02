import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { SECTION_TITLES, type Lang, type Resume, type Bullet } from "../resume/schema";
import { cleanPdfText as c } from "./text";

const s = StyleSheet.create({
  page: { paddingVertical: 43, paddingHorizontal: 47, fontFamily: "EB Garamond", fontSize: 10.5, lineHeight: 1.25, color: "#111" },
  name: { fontSize: 20, fontWeight: 700, textAlign: "center", lineHeight: 1.2, marginBottom: 2 },
  contact: { textAlign: "center", fontSize: 10, marginTop: 2, marginBottom: 6 },
  section: { marginTop: 8 },
  sectionTitle: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, borderBottomWidth: 0.75, borderBottomColor: "#111", paddingBottom: 1, marginBottom: 4 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontWeight: 700 },
  italic: { fontStyle: "italic" },
  entry: { marginBottom: 4 },
  bulletRow: { flexDirection: "row", paddingLeft: 8, marginTop: 1 },
  bulletDot: { width: 9 },
  bulletText: { flex: 1 },
});

function Row({ left, right, style }: { left: string; right: string; style?: typeof s.bold | typeof s.italic }) {
  if (!left && !right) return null;
  return (
    <View style={s.row} wrap={false}>
      <Text style={style}>{c(left)}</Text>
      <Text style={style}>{c(right)}</Text>
    </View>
  );
}

function Bullets({ items }: { items: Bullet[] }) {
  return (
    <>
      {items.filter((b) => c(b.text)).map((b) => (
        <View key={b.id} style={s.bulletRow} wrap={false}>
          <Text style={s.bulletDot}>•</Text>
          <Text style={s.bulletText}>{c(b.text)}</Text>
        </View>
      ))}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function range(start: string, end: string) {
  return [start, end].map(c).filter(Boolean).join(" – ");
}

export function HarvardDocument({ resume, lang }: { resume: Resume; lang: Lang }) {
  const t = SECTION_TITLES[lang];
  const b = resume.basics;
  const contact = [b.location, b.phone, b.email, b.linkedin, b.website].map(c).filter(Boolean).join("  ·  ");
  const skillsBlock = resume.skills.length > 0 || resume.languages.length > 0;

  return (
    <Document title={c(b.name) || "CV"} author={c(b.name)} creator="CVEngine" producer="CVEngine">
      <Page size="LETTER" style={s.page}>
        {c(b.name) ? <Text style={s.name}>{c(b.name)}</Text> : null}
        {contact ? <Text style={s.contact}>{contact}</Text> : null}

        {resume.experience.length > 0 && (
          <Section title={t.experience}>
            {resume.experience.map((e) => (
              <View key={e.id} style={s.entry}>
                <Row left={e.company} right={e.location} style={s.bold} />
                <Row left={e.role} right={range(e.start, e.end)} style={s.italic} />
                <Bullets items={e.bullets} />
              </View>
            ))}
          </Section>
        )}

        {resume.projects.length > 0 && (
          <Section title={t.projects}>
            {resume.projects.map((p) => (
              <View key={p.id} style={s.entry}>
                <Row left={p.name} right={p.date} style={s.bold} />
                <Bullets items={p.bullets} />
              </View>
            ))}
          </Section>
        )}

        {resume.education.length > 0 && (
          <Section title={t.education}>
            {resume.education.map((e) => (
              <View key={e.id} style={s.entry}>
                <Row left={e.institution} right={e.location || range(e.start, e.end)} style={s.bold} />
                <Row left={e.degree} right={e.location ? range(e.start, e.end) : ""} style={s.italic} />
                {c(e.details) ? <Text>{c(e.details)}</Text> : null}
              </View>
            ))}
          </Section>
        )}

        {resume.certifications.length > 0 && (
          <Section title={t.certifications}>
            <Text>{resume.certifications.map(c).join(", ")}</Text>
          </Section>
        )}

        {skillsBlock && (
          <Section title={resume.skills.length && resume.languages.length ? t.skillsAndLanguages : resume.skills.length ? t.skills : t.languages}>
            {resume.skills.length > 0 && (
              <Text><Text style={s.bold}>{t.skills}: </Text>{resume.skills.map(c).join(", ")}</Text>
            )}
            {resume.languages.length > 0 && (
              <Text><Text style={s.bold}>{t.languages}: </Text>{resume.languages.map(c).join(", ")}</Text>
            )}
          </Section>
        )}
      </Page>
    </Document>
  );
}
