# CVEngine Express Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A self-serve web app where a person uploads their CV, gets a free 0–100 diagnosis, edits an AI-improved Harvard-format version, pays S/ 9.90 via Mercado Pago and downloads a clean PDF.

**Architecture:** A fresh Next.js App Router app replaces the old code at the root of branch `cvengine-express` (`main` keeps the old app). One zod `Resume` schema flows through AI extraction, rule-based diagnosis, the editor, the PDF renderer and the orders table. External services (Gemini, Mercado Pago, Supabase) sit behind small modules with an in-memory/mock implementation selected by `SERVICES_MODE=mock`, so dev, tests and E2E run without credentials.

**Tech Stack:** Node 22, Next.js 16, React 19, TypeScript, zod 4, @react-pdf/renderer, unpdf, mammoth (DOCX text), @supabase/supabase-js, Gemini REST API (`gemini-2.5-flash`), Mercado Pago REST API (Checkout Pro), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-02-cvengine-express-design.md`

## Global Constraints

- Price: **S/ 9.90**, currency `PEN`, stored as `amount_cents = 990`. One-time payment.
- Re-download window: **7 days** after `paid_at`.
- Usage limits per hashed IP per UTC day: **5 analyses, 40 improvements**.
- Upload: PDF or DOCX only, **max 4 MB** (Vercel body limit; was 5 MB). Uploaded files are never persisted.
- The AI never adds facts: an improvement that introduces a number, a capitalized proper noun or a year not present in the original is discarded.
- The score is computed by code (`diagnose`), never by the AI.
- PDF download requires `orders.status = 'paid'`; the return URL never marks an order paid; only a verified webhook does.
- UI copy in Spanish. CV output language: `es` or `en` (section titles switch).
- Template: Harvard only. No user accounts.
- Never say "puntaje oficial ATS"; label it "Puntaje CVEngine".
- Secrets only server-side: `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `IP_HASH_SALT`. Public: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`.

## Review Focus

1. CV text with characters outside Latin-1 (curly quotes, “•”, emojis, ñ, tildes, Chinese name) → the PDF renders without throwing (Task 3 test `renders unicode`).
2. Scanned/image-only PDF or a PDF whose AI extraction returns garbage → user sees a clear message and a "llenar a mano" path, never a 500 (Task 5 test `invalid model JSON → ExtractionFailed`, Task 8 test `analyze returns 422 on extraction failure`).
3. Duplicate / out-of-order / forged Mercado Pago webhooks → idempotent; forged signature 401; amount mismatch does not mark paid (Task 10 tests).
4. User reloads or closes the tab mid-edit → draft restored from localStorage; corrupted localStorage value → falls back to empty draft (Task 9 test `loadDraft ignores invalid JSON`).
5. Someone requests `/api/orders/<id>/pdf` for an unpaid, unknown or expired order → 402 / 404 / 410, never a PDF (Task 10 tests).

---

## File Structure

```
src/
  lib/
    env.ts                       servicesMode(), required env access
    resume/schema.ts             ResumeSchema, Resume, Lang, emptyResume(), SECTION_TITLES
    resume/sample.ts             sampleResume (used by mocks and landing)
    diagnosis/verbs.ts           ACTION_VERBS_ES, ACTION_VERBS_EN
    diagnosis/diagnose.ts        diagnose(resume, meta) -> Diagnosis
    pdf/fonts/*.woff             EB Garamond 400/400i/700 (latin + latin-ext)
    pdf/HarvardDocument.tsx      react-pdf document
    pdf/render.ts                renderResumePdf(resume, lang) -> Promise<Uint8Array>
    files/readUpload.ts          readUpload(file) -> { text, pageCount, mime, bytes }
    ai/gemini.ts                 generateJson(parts, schema) (live + mock)
    ai/extract.ts                extractResume(upload) -> ExtractResult
    ai/guard.ts                  introducesNewFacts(original, candidate) -> boolean
    ai/improve.ts                improveBullet(text, lang) -> ImproveResult
    store/types.ts               OrdersStore, UsageStore, ClaimsStore interfaces, Order type
    store/memory.ts              in-memory implementations
    store/supabase.ts            Supabase implementations
    store/index.ts               getStores()
    usage/limit.ts               hashIp(ip), consume(kind, ip) -> boolean
    pay/mercadopago.ts           createCheckout(order), fetchPayment(id), verifyWebhookSignature(...)
    orders/service.ts            createOrder, handlePaymentNotification, getDownloadableOrder
  app/
    layout.tsx, globals.css
    page.tsx                     landing
    analizar/page.tsx            upload + diagnosis
    editor/page.tsx              editor + preview + pay
    listo/page.tsx               payment result + download
    terminos/page.tsx, privacidad/page.tsx, reclamaciones/page.tsx
    sitemap.ts, robots.ts
    api/analyze/route.ts         POST multipart
    api/improve/route.ts         POST json
    api/orders/route.ts          POST create order
    api/orders/[id]/route.ts     GET status
    api/orders/[id]/pdf/route.ts GET pdf
    api/webhooks/mercadopago/route.ts
    api/claims/route.ts          POST libro de reclamaciones
    api/dev/pay/route.ts         mock-mode only: mark paid + redirect
  components/
    ResumePreview.tsx            HTML Harvard preview (same layout as PDF)
    DiagnosisCard.tsx
    editor/draft.ts              loadDraft/saveDraft (localStorage)
    editor/ResumeForm.tsx, BulletEditor.tsx
supabase/migrations/0001_express.sql
tests/ (vitest, mirrors src/lib)   e2e/flow.spec.ts (playwright)
.github/workflows/ci.yml
README.md                        setup + deploy steps for the owner
```

---

### Task 1: Fresh project skeleton

**Files:**
- Delete on this branch: `src/`, `tests/`, `supabase/`, `archive/`, `docs/` (except `docs/superpowers/`), `.github/workflows/*`, `proxy.ts`, `REBUILD-CONTRACT.md`, `DOCUMENTATION-MAP.md`, `vercel.json`
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `.env.example`, `src/app/layout.tsx`, `src/app/page.tsx` (placeholder), `src/app/globals.css`, `src/lib/env.ts`, `tests/env.test.ts`, `.github/workflows/ci.yml`

**Interfaces:**
- Produces: `servicesMode(): "live" | "mock"` (mock when `SERVICES_MODE=mock` or when `NODE_ENV !== "production"` and `GEMINI_API_KEY` is unset); `requireEnv(name: string): string` (throws `Error("MISSING_ENV:<name>")`); `siteUrl(): string` (`NEXT_PUBLIC_SITE_URL` or `http://localhost:3000`).

- [ ] **Step 1:** Remove the old app files listed above with `git rm -r`. Write `package.json` (name `cvengine`, scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`=`vitest run`, `e2e`=`playwright test`, `verify`) and install: `next@16.3.3 react@19.2.0 react-dom@19.2.0 zod@4.1.5 @react-pdf/renderer unpdf mammoth @supabase/supabase-js` and dev deps `typescript vitest @playwright/test eslint eslint-config-next @types/node @types/react @types/react-dom`. Use `@playwright/test` version matching the preinstalled Playwright.
- [ ] **Step 2: Write failing test** `tests/env.test.ts`: `servicesMode()` returns `"mock"` with `SERVICES_MODE=mock`; returns `"live"` with `SERVICES_MODE=live`; `requireEnv("NOPE")` throws `MISSING_ENV:NOPE`.
- [ ] **Step 3:** Run `npm test` → FAIL (module missing). Implement `src/lib/env.ts`. Run → PASS.
- [ ] **Step 4:** CI workflow `ci.yml`: on push/PR, Node 22, `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` with `SERVICES_MODE=mock`.
- [ ] **Step 5:** `npm run verify` passes. Commit `chore: fresh CVEngine Express skeleton`.

### Task 2: Resume schema and sample

**Files:** Create `src/lib/resume/schema.ts`, `src/lib/resume/sample.ts`, `tests/resume/schema.test.ts`

**Interfaces:**
- Produces:
```ts
type Lang = "es" | "en";
type Bullet = { id: string; text: string };                       // text ≤ 400
type Experience = { id: string; company: string; role: string; location: string; start: string; end: string; bullets: Bullet[] }; // ≤ 12 bullets
type Education = { id: string; institution: string; degree: string; location: string; start: string; end: string; details: string };
type Project = { id: string; name: string; date: string; bullets: Bullet[] };
type Resume = {
  basics: { name: string; email: string; phone: string; location: string; linkedin: string; website: string };
  experience: Experience[];   // ≤ 15
  education: Education[];     // ≤ 8
  projects: Project[];        // ≤ 8
  skills: string[];           // ≤ 40
  languages: string[];        // ≤ 10
  certifications: string[];   // ≤ 20
};
ResumeSchema: z.ZodType<Resume>   // all strings trimmed, missing optional strings default ""
emptyResume(): Resume
SECTION_TITLES: Record<Lang, { experience; education; projects; skills; languages; certifications; skillsAndLanguages }>
sampleResume: Resume   // "Ana Lucía Torres Ramírez" data from the mockup
```
- ES titles: Experiencia, Educación, Proyectos, Habilidades, Idiomas, Certificaciones, "Habilidades e idiomas". EN: Experience, Education, Projects, Skills, Languages, Certifications, "Skills & Languages".

- [ ] **Step 1: Failing tests:** `ResumeSchema.parse(sampleResume)` succeeds; parsing `{ basics: { name: "  Ana " } }` yields `basics.name === "Ana"` and `experience` `[]`; a bullet of 401 chars fails; `emptyResume()` parses.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: resume schema`.

### Task 3: Harvard PDF renderer

**Files:** Create `src/lib/pdf/fonts/` (EB Garamond woff files copied from `@fontsource/eb-garamond` — add as dev dependency, copy `latin` and `latin-ext` 400, 400-italic, 700), `src/lib/pdf/HarvardDocument.tsx`, `src/lib/pdf/render.ts`, `tests/pdf/render.test.ts`

**Interfaces:**
- Consumes: `Resume`, `Lang`, `SECTION_TITLES`.
- Produces: `renderResumePdf(resume: Resume, lang: Lang): Promise<Uint8Array>`.

Layout (Letter, margins 0.6in, base 10.5pt): name centered 20pt bold; contact line centered, items joined by ` · `, empty items skipped; section title uppercase 11pt bold with 0.75pt bottom rule; experience entry = row(company bold | location) + row(role italic | `start – end` italic); bullets with `•` hanging indent; skills/languages as `Label: a, b, c`. Sections with no content are omitted. Font fallback: register EB Garamond; any glyph missing is replaced by react-pdf (no throw). Strip emoji/pictographs (`\p{Extended_Pictographic}`) before render.

- [ ] **Step 1: Failing tests:**
  - `renders sample` → output starts with `%PDF`, length > 5000.
  - `renders unicode` → resume with name `"Zoë Ñañez 李"`, bullet `“Lideré” equipo • 50% 🚀` renders without throwing.
  - `extracts as text` → use `unpdf` `extractText` on the output; it contains `"Banco Andino"` and `"EXPERIENCIA"`; with `lang "en"` contains `"EXPERIENCE"`.
  - `omits empty sections` → resume without projects: text does not contain `"PROYECTOS"`.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: Harvard PDF renderer`.

### Task 4: Rule-based diagnosis

**Files:** Create `src/lib/diagnosis/verbs.ts`, `src/lib/diagnosis/diagnose.ts`, `tests/diagnosis/diagnose.test.ts`

**Interfaces:**
- Consumes: `Resume`.
- Produces:
```ts
type DocumentMeta = { pageCount: number; hasSelectableText: boolean; layoutIssues: string[]; spellingIssues: number };
type CriterionId = "contact" | "sections" | "actionVerbs" | "metrics" | "length" | "dates" | "ats" | "writing";
type Criterion = { id: CriterionId; label: string; score: number; max: number; status: "ok" | "warn" | "bad"; tip: string };
type Diagnosis = { score: number; criteria: Criterion[]; topIssues: Criterion[] };
diagnose(resume: Resume, meta: DocumentMeta): Diagnosis
```
Rules (max points): contact 10 (−2.5 per empty email/phone/location/linkedin); sections 10 (−4 per missing experience/education/skills, min 0); actionVerbs 15 × ratio of bullets whose first word (lowercased, accents stripped) is in the verb lists or ends in Spanish preterite `é`/`ó` (before stripping) or English `ed`; metrics 20 × min(1, ratio of bullets matching `/\d/` ÷ 0.4); length 10 (pages ≤ 1 → 10; 2 pages → 10 if ≥ 4 experience entries else 5; ≥ 3 → 0); dates 10 (−2 per entry with empty `start` or `end`, −2 per pair not in reverse chronological order by last 4-digit year, `Actualidad|Presente|Present|Actual` = current year); ats 15 (0 if `!hasSelectableText`, else 15 − 5 × layoutIssues.length, min 0); writing 10 (−2 per bullet containing a first-person word `yo|mi|mis|me|i|my`, −1 per bullet > 220 chars, −1 per spelling issue, min 0). With zero bullets, actionVerbs and metrics score 0. `status`: ≥ 80 % of max ok, ≥ 50 % warn, else bad. `score` = round(sum). `topIssues` = the 3 criteria with the largest `max − score` among those not `ok`. Labels and tips in Spanish (one sentence each, actionable).

- [ ] **Step 1: Failing tests:**
  - perfect resume (all contact, 3 sections, every bullet "Lideré … 30%", 1 page, ordered dates, selectable, no issues) → `score === 100`, `topIssues.length === 0`.
  - missing linkedin and phone → contact score 5.
  - 2 of 4 bullets with digits → metrics `20` (ratio 0.5 ≥ 0.4); 1 of 5 → `10`.
  - image-only meta → ats 0 and `topIssues` contains `ats`.
  - empty resume + `pageCount 1` → score ≤ 25, no throw.
  - dates `[{start:"2019",end:"2020"},{start:"2021",end:"Actualidad"}]` (older first) → dates 8.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: rule-based CV diagnosis`.

### Task 5: Upload reading and AI extraction

**Files:** Create `src/lib/files/readUpload.ts`, `src/lib/ai/gemini.ts`, `src/lib/ai/extract.ts`, `tests/files/readUpload.test.ts`, `tests/ai/extract.test.ts`, fixture `tests/fixtures/cv.pdf` (generate from `renderResumePdf(sampleResume,"es")`), `tests/fixtures/cv.docx` (small docx with "Banco Andino")

**Interfaces:**
- Produces:
```ts
class UploadRejected extends Error { code: "TOO_LARGE" | "UNSUPPORTED_TYPE" | "EMPTY" }
readUpload(file: File): Promise<{ mime: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"; bytes: Uint8Array; text: string; pageCount: number }>
// type check by magic bytes (%PDF / PK zip) not just extension. DOCX pageCount = max(1, ceil(words/500)).
generateJson<T>(input: { system: string; parts: GeminiPart[]; schema: z.ZodType<T>; mock: () => T }): Promise<T>
// live: POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent, responseMimeType application/json, temperature 0.2, timeout 30s, 1 retry on 5xx/timeout/invalid JSON. Throws AIUnavailable.
type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };
class AIUnavailable extends Error {}  class ExtractionFailed extends Error {}
type ExtractResult = { resume: Resume; meta: DocumentMeta };
extractResume(upload: Awaited<ReturnType<typeof readUpload>>): Promise<ExtractResult>
```
`extractResume`: PDF → send `inlineData` (base64 PDF); DOCX → send `text`. Model returns `{ resume, layoutIssues: string[], spellingIssues: number }`. Prompt (Spanish/English agnostic): copy facts verbatim, never invent, keep original language, layoutIssues only from {"tablas","dos columnas","texto en imágenes","encabezado/pie con datos"}. `meta.hasSelectableText = upload.text.trim().length >= 200`. If parsed resume has empty `basics.name` and no experience and no education → `ExtractionFailed`. IDs assigned by code (`crypto.randomUUID()`), not the model. Mock returns `sampleResume` with `layoutIssues: []`, `spellingIssues: 1`.

- [ ] **Step 1: Failing tests:** readUpload rejects 6 MB → `TOO_LARGE`; rejects `.pdf` named PNG bytes → `UNSUPPORTED_TYPE`; reads fixture PDF → `pageCount 1`, text contains "Banco Andino"; reads fixture DOCX → text contains "Banco Andino". extract (with `generateJson` stubbed via `vi.mock`): valid model output → resume parsed with fresh ids; model output with empty name/experience/education → `ExtractionFailed`; `invalid model JSON → ExtractionFailed` when stub throws zod error.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: upload reading and AI extraction`.

### Task 6: Bullet improvement with fact guard

**Files:** Create `src/lib/ai/guard.ts`, `src/lib/ai/improve.ts`, `tests/ai/guard.test.ts`, `tests/ai/improve.test.ts`

**Interfaces:**
- Produces:
```ts
introducesNewFacts(original: string, candidate: string): boolean
// true if candidate has any number token (\d+[.,]?\d*%?), 4-digit year, or capitalized word not at sentence start
// that is absent (case-insensitive, accent-insensitive) from original. Allowlist of tool/brand words is NOT used.
type ImproveResult = { status: "improved"; text: string; askForMetric: boolean } | { status: "unchanged"; reason: "guard" | "ai_unavailable" };
improveBullet(text: string, lang: Lang): Promise<ImproveResult>
```
Prompt: rewrite as action verb + what + result using only given facts, ≤ 220 chars, same language as `lang`, return `{ text, askForMetric }` where askForMetric = no measurable result present. Mock: capitalize first letter, ensure final period, `askForMetric: !/\d/.test(text)`.

- [ ] **Step 1: Failing tests:** guard: `("hacía dashboards en power bi", "Diseñé dashboards en Power BI")` → false; adding "40%" → true; adding "en Google" → true; adding "2023" → true. improve (stub generateJson): guard-violating output → `{status:"unchanged",reason:"guard"}`; generateJson throws AIUnavailable → `reason:"ai_unavailable"`.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: guarded bullet improvement`.

### Task 7: Stores, usage limits, migration

**Files:** Create `src/lib/store/{types,memory,supabase,index}.ts`, `src/lib/usage/limit.ts`, `supabase/migrations/0001_express.sql`, `tests/store/memory.test.ts`, `tests/usage/limit.test.ts`

**Interfaces:**
- Produces:
```ts
type OrderStatus = "pending" | "paid";
type Order = { id: string; resume: Resume; lang: Lang; status: OrderStatus; amountCents: number; mpPaymentId: string | null; createdAt: Date; paidAt: Date | null };
interface OrdersStore { create(o: { resume: Resume; lang: Lang; amountCents: number }): Promise<Order>; get(id: string): Promise<Order | null>; markPaid(id: string, mpPaymentId: string, at: Date): Promise<Order> /* idempotent: already paid returns current */ }
interface UsageStore { increment(ipHash: string, day: string, kind: "analyses" | "improvements"): Promise<number> /* returns new count, atomic */ }
type Claim = { kind: "reclamo" | "queja"; name: string; docId: string; address: string; phone: string; email: string; detail: string; request: string; orderId: string };
interface ClaimsStore { create(c: Claim): Promise<{ code: string }> /* code "LR-YYYY-000123" */ }
getStores(): { orders: OrdersStore; usage: UsageStore; claims: ClaimsStore }   // memory in mock mode (module singleton), supabase in live
hashIp(ip: string): string   // sha256(IP_HASH_SALT + ip) hex; salt "dev-salt" in mock
consume(kind: "analyses" | "improvements", ip: string): Promise<boolean>   // limits 5 / 40 per UTC day
```
SQL: tables `orders` (uuid pk default gen_random_uuid(), resume jsonb, lang text check in ('es','en'), status text check in ('pending','paid') default 'pending', amount_cents int, mp_payment_id text unique, created_at timestamptz default now(), paid_at timestamptz), `usage` (ip_hash text, day date, analyses int default 0, improvements int default 0, pk(ip_hash, day)), `claims` (seq bigserial, id uuid, fields above, created_at); RLS enabled with no policies on all three; function `increment_usage(p_ip_hash text, p_day date, p_kind text) returns int` (insert … on conflict do update, returning the column) callable by service role only.

- [ ] **Step 1: Failing tests:** memory orders create/get/markPaid; `markPaid` twice keeps first `paidAt`; `consume("analyses", ip)` true 5 times then false; different IPs independent; claims codes increment `LR-2026-000001`, `…002`.
- [ ] **Step 2:** Run → FAIL. Implement (Supabase impl uses service-role client, `rpc("increment_usage")`). Run → PASS. Commit `feat: stores, usage limits, migration`.

### Task 8: Analyze and improve API routes

**Files:** Create `src/app/api/analyze/route.ts`, `src/app/api/improve/route.ts`, `src/lib/http/clientIp.ts`, `tests/api/analyze.test.ts`, `tests/api/improve.test.ts`

**Interfaces:**
- Consumes: `readUpload`, `extractResume`, `diagnose`, `improveBullet`, `consume`.
- Produces:
  - `POST /api/analyze` multipart field `file` → 200 `{ resume: Resume, diagnosis: Diagnosis }`; 400 `{error:"NO_FILE"}`; 413 `TOO_LARGE`; 415 `UNSUPPORTED_TYPE`; 422 `EXTRACTION_FAILED`; 429 `LIMIT_REACHED`; 503 `AI_UNAVAILABLE`.
  - `POST /api/improve` `{ text: string (1..400), lang }` → 200 `ImproveResult`; 400 `INVALID_INPUT`; 429 `LIMIT_REACHED`.
  - `clientIp(req: Request): string` from `x-forwarded-for` first entry, fallback `"0.0.0.0"`.
  - Every error body is `{ error: CODE, message: string }` with Spanish message. Unexpected errors → 500 `INTERNAL` and `console.error` with no CV content.

- [ ] **Step 1: Failing tests** (call route handlers directly, mock mode): fixture PDF → 200 with `diagnosis.score` number; no file → 400; 6th call same IP → 429; `analyze returns 422 on extraction failure` (stub extract throws ExtractionFailed); improve empty text → 400; improve ok → 200 status `"improved"`.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: analyze and improve endpoints`.

### Task 9: Upload/diagnosis page and editor

**Files:** Create `src/components/ResumePreview.tsx`, `src/components/DiagnosisCard.tsx`, `src/components/editor/draft.ts`, `src/components/editor/ResumeForm.tsx`, `src/components/editor/BulletEditor.tsx`, `src/app/analizar/page.tsx`, `src/app/editor/page.tsx`, `tests/editor/draft.test.ts`

**Interfaces:**
- Consumes: API from Task 8, `Resume`, `Diagnosis`, `SECTION_TITLES`.
- Produces: `loadDraft(): { resume: Resume; lang: Lang; diagnosis: Diagnosis | null } | null`, `saveDraft(d)`, `clearDraft()` (key `cvengine.draft.v1`; try/catch everywhere; invalid JSON or schema failure → `null`).

Behavior (visual style follows the approved mockup `cvengine-maqueta.html`: Inter UI, EB Garamond CV, navy `#1f3a5f`, gold `#c8a24a`):
- `/analizar`: drop zone (PDF/DOCX ≤ 5 MB, client-side check too), progress state "Analizando tu CV…", then `DiagnosisCard` (big score, 8 criteria with ok/warn/bad colors, top 3 issues with tips) + button "Ver mi CV mejorado" → saves draft → `/editor`. Error states map each API code to a Spanish message; 422/503 offer "Llenar mis datos a mano" → `/editor` with `emptyResume()`. Link "No tengo CV" → `/editor` empty.
- `/editor`: two columns (form | sticky preview with "VISTA PREVIA" watermark), stacked on < 860px. Form edits every Resume field; add/remove entries and bullets. Each bullet has "✨ Mejorar": shows suggestion inline with "Aceptar" / "Descartar"; if `askForMetric` show hint "Agrega una cifra si la tienes (ej. cuántos, cuánto %)"; `unchanged` shows "No pudimos mejorarla sin cambiar los hechos". ES/EN toggle. Autosave draft on every change (debounced 400 ms). Sticky bottom bar "Descargar PDF — S/ 9.90" (wired in Task 10).
- `ResumePreview` renders the same sections/order as `HarvardDocument`.

- [ ] **Step 1: Failing tests:** `loadDraft ignores invalid JSON` (set `"{bad"` → null); round-trip save/load equals input; draft with schema-invalid resume → null. (Use jsdom environment for this file.)
- [ ] **Step 2:** Run → FAIL. Implement draft.ts → PASS. Build the pages and components.
- [ ] **Step 3:** `npm run dev` in mock mode; with Playwright script: upload `tests/fixtures/cv.pdf` on `/analizar`, see score, go to editor, click Mejorar, accept, reload page → edits persist. Screenshot desktop and 390px width; no horizontal scroll.
- [ ] **Step 4:** `npm run verify`. Commit `feat: diagnosis page and editor`.

### Task 10: Orders, Mercado Pago, webhook, download

**Files:** Create `src/lib/pay/mercadopago.ts`, `src/lib/orders/service.ts`, `src/app/api/orders/route.ts`, `src/app/api/orders/[id]/route.ts`, `src/app/api/orders/[id]/pdf/route.ts`, `src/app/api/webhooks/mercadopago/route.ts`, `src/app/api/dev/pay/route.ts`, `src/app/listo/page.tsx`, `tests/pay/signature.test.ts`, `tests/orders/service.test.ts`, `tests/api/pdf.test.ts`

**Interfaces:**
- Produces:
```ts
createCheckout(order: Order): Promise<{ checkoutUrl: string }>
// live: POST https://api.mercadopago.com/checkout/preferences, Bearer MP_ACCESS_TOKEN,
// items [{ title: "CV formato Harvard (PDF)", quantity: 1, unit_price: 9.9, currency_id: "PEN" }],
// external_reference: order.id, notification_url: `${siteUrl()}/api/webhooks/mercadopago`,
// back_urls.success|pending|failure: `${siteUrl()}/listo?orden=${order.id}`, auto_return: "approved". Returns init_point.
// mock: `${siteUrl()}/api/dev/pay?orden=${order.id}`
fetchPayment(paymentId: string): Promise<{ id: string; status: string; externalReference: string; amount: number; currency: string }>
verifyWebhookSignature(input: { xSignature: string; xRequestId: string; dataId: string; secret: string }): boolean
// x-signature "ts=…,v1=…"; manifest `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${ts};`; HMAC-SHA256 hex, timingSafeEqual
createOrder(resume: Resume, lang: Lang): Promise<{ orderId: string; checkoutUrl: string }>
handlePaymentNotification(paymentId: string): Promise<"marked_paid" | "already_paid" | "ignored">
// ignored when status !== "approved", order missing, currency !== "PEN" or amount !== 9.90
getDownloadableOrder(id: string, now: Date): Promise<{ kind: "ok"; order: Order } | { kind: "not_found" } | { kind: "unpaid" } | { kind: "expired" }>
```
Routes: `POST /api/orders {resume, lang}` → 200 `{orderId, checkoutUrl}` / 400 `INVALID_RESUME`. `GET /api/orders/[id]` → `{status}` / 404. `GET /api/orders/[id]/pdf` → 200 PDF (`Content-Disposition: attachment; filename="CV-<Name-Slug>.pdf"`, `Cache-Control: private, no-store`) / 404 / 402 / 410; id must be UUID else 404. Webhook: reads `type`/`data.id` from body or query; non-`payment` types → 200; bad signature → 401; else `handlePaymentNotification` → 200; MP API failure → 500 (MP retries). `/api/dev/pay` exists only when `servicesMode()==="mock"` (else 404): marks paid and redirects to `/listo?orden=`. `/listo`: polls `GET /api/orders/[id]` every 2 s up to 60 s; paid → "¡Pago confirmado!" + download button + "Guarda este link: válido 7 días"; still pending → "Tu pago está en proceso; esta página se actualizará" + retry; clears local draft only after paid. Editor pay button: `POST /api/orders` → `location.href = checkoutUrl`.

- [ ] **Step 1: Failing tests:**
  - signature: valid HMAC → true; tampered `v1` → false; malformed header → false.
  - service (stores memory, fetchPayment stubbed): approved PEN 9.9 → `marked_paid`; same again → `already_paid`; amount 1.0 → `ignored` and order stays pending; status `"pending"` → `ignored`; unknown externalReference → `ignored`.
  - pdf route: unknown uuid → 404; non-uuid → 404; pending → 402; paid → 200 `application/pdf`; paid 8 days ago → 410.
  - webhook route: forged signature → 401.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS. Commit `feat: checkout, webhook and protected download`.

### Task 11: Landing, legal pages, Libro de Reclamaciones, SEO

**Files:** Create `src/app/page.tsx` (replace placeholder), `src/app/terminos/page.tsx`, `src/app/privacidad/page.tsx`, `src/app/reclamaciones/page.tsx`, `src/app/api/claims/route.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/components/SiteFooter.tsx`, `tests/api/claims.test.ts`

**Interfaces:**
- Consumes: `ClaimsStore`, `sampleResume`, `ResumePreview`.
- Produces: `POST /api/claims` (body = `Claim` validated with zod, all required except `orderId`) → 201 `{ code }` / 400.

Add `@vercel/analytics` `<Analytics />` in `layout.tsx` plus custom events `upload_started`, `diagnosis_shown`, `editor_opened`, `checkout_started`, `paid` (spec funnel metrics). Landing follows the mockup with the spec's new primary CTA "Sube tu CV y recibe tu diagnóstico gratis" → `/analizar`; secondary "No tengo CV" → `/editor`. Sections: hero with sample CV preview, cómo funciona (Sube → Diagnóstico → Mejora y descarga), qué revisamos (the 8 criteria), precio (Gratis vs S/ 9.90), FAQ (the 4 from the mockup + "¿El puntaje es oficial?" → "Es el Puntaje CVEngine, basado en criterios que usan los reclutadores y los ATS; no existe un puntaje oficial único."). Metadata: title "CV formato Harvard gratis: diagnóstico y PDF listo para ATS | CVEngine", Spanish description, Open Graph. Footer on every page: links Términos, Privacidad, Libro de Reclamaciones (with the standard book icon text "Libro de Reclamaciones"), owner name/RUC placeholders from env `NEXT_PUBLIC_OWNER_NAME`, `NEXT_PUBLIC_OWNER_RUC`. Privacy text states: uploaded files are not stored, draft lives in the browser, the CV is stored only on purchase for 7-day re-download, AI provider Google Gemini processes the content.

- [ ] **Step 1: Failing test:** claims route valid → 201 with code matching `/^LR-\d{4}-\d{6}$/`; missing `detail` → 400.
- [ ] **Step 2:** Run → FAIL. Implement → PASS. Build pages; screenshot landing desktop + 390px.
- [ ] **Step 3:** `npm run verify`. Commit `feat: landing, legal pages and complaints book`.

### Task 12: End-to-end test, README, push

**Files:** Create `playwright.config.ts`, `e2e/flow.spec.ts`, `README.md`

- [ ] **Step 1: E2E** (webServer `npm run build && npm start` with `SERVICES_MODE=mock`, `--trace off`): landing → "Sube tu CV" → upload `tests/fixtures/cv.pdf` → score visible → "Ver mi CV mejorado" → click first "✨ Mejorar" → "Aceptar" → "Descargar PDF — S/ 9.90" → lands on `/listo` paid → download event yields a file starting `%PDF`. Second test: direct `GET /api/orders/<new pending id>/pdf` → 402.
- [ ] **Step 2:** Run `npm run e2e -- --trace off` → PASS. Add an `e2e` job to `ci.yml`.
- [ ] **Step 3: README** (Spanish): what it is; local run in mock mode (`npm install`, `npm run dev`); owner setup checklist from spec §6 with exact env var names; applying `supabase/migrations/0001_express.sql`; configuring Mercado Pago webhook URL `https://<dominio>/api/webhooks/mercadopago` and secret; Vercel project settings (branch, env vars, `SERVICES_MODE=live`); first real purchase check.
- [ ] **Step 4:** `npm run verify && npm run e2e -- --trace off`. Commit `test: end-to-end purchase flow; docs: setup guide`. Push branch `cvengine-express` (requires write access to the repo).
