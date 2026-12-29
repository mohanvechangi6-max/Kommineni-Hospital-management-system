# Architectural Decisions — Kommineni Super Speciality Hospital

This document records technical and product architecture decisions made during Phase 0 and Phase 1.

## 1. Repository & Directory Structure
- **Decision**: Preserve the existing Vite + TypeScript client root (`src/`) while organizing the backend under `server/src/` and booting both through a single full-stack entry point `server.ts` on port `3000`.
- **Rationale**: The pre-existing workspace already uses `/index.html`, `/src/`, `/vite.config.ts` (including asset copy hooks for `src/assets`), and root `package.json`. Keeping the frontend in `src/` with full sub-directory separation (`assets/`, `components/`, `layouts/`, `pages/`, `features/`, `hooks/`, `context/`, `services/`, `utils/`, `styles/`, `locales/`) and backend in `server/src/` (`config/`, `controllers/`, `services/`, `models/`, `routes/`, `middleware/`, `validators/`, `sockets/`, `jobs/`, `utils/`, `tests/`) avoids duplicate configs and guarantees zero-friction dev preview and production builds.

## 2. TypeScript Across Client & Server
- **Decision**: Maintain TypeScript across both frontend (`src/`) and backend (`server/src/`) rather than converting the existing TypeScript template back to plain JavaScript.
- **Rationale**: Existing workspace tooling (`tsconfig.json`, `npm run lint` running `tsc --noEmit`, `tsx`) is already configured for TypeScript. TypeScript strengthens schema, API response envelope, and i18n key safety across phases.

## 3. Database & Replica Set Strategy
- **Decision**: Use MongoDB via Mongoose (`server/src/config/database.ts`). In production (`NODE_ENV=production`), `MONGODB_URI` is strictly required at startup (fail-fast). In development and automated tests, if `MONGODB_URI` is unset, the server boots a real local MongoDB replica set using `mongodb-memory-server` (`MongoMemoryReplSet`), enabling real Mongoose schemas, indexes, queries, and transactions from Phase 1 onward.
- **Rationale**: Ensures every feature shown in development works against a genuine MongoDB instance without requiring pre-provisioned external cloud credentials during Phase 1, while remaining 100% compatible with MongoDB Atlas in production.

## 4. Demo Content & No-Invented-Facts Guardrails
- **Decision**:
  - Public content models (`Department`, `Doctor`, `Facility`, `HealthPackage`, `Article`, `Feedback`, `HospitalSettings`) include `status` (`draft` | `published`), `isDemo` (`boolean`), `verifiedBy`, and `verifiedAt`.
  - In `NODE_ENV=production`, the demo seed script refuses to execute, and all public API queries enforce `{ status: 'published', isDemo: { $ne: true } }`.
  - In non-production environments, published demo records (`isDemo: true`) are returned alongside real published records and must display a visible `"Demo content"` label in the UI.
  - All 13 core specialty departments (Cardiology, Neurology, Orthopaedics, General Medicine, General Surgery, Gastroenterology, Nephrology, Urology, Dermatology, Paediatrics, Gynaecology, ENT, Pulmonology) are seeded as `draft` unpublished templates so admins can verify and publish them later; a curated subset of explicitly marked `"Demo"` entries is published in non-production only so the homepage layout and API flows can be verified end-to-end.
  - `HospitalSettings` leaves unverified contact details (address, hospital phone, hours, map embed URL) unset (`null`) by default so the UI renders `"Details coming soon"` honestly, while always showing India's national emergency number (`112`).

## 5. API Contract & Security Baseline
- **Decision**:
  - All API routes are versioned under `/api/v1`.
  - Standard response envelopes: `{ success: true, data, meta }` and `{ success: false, error: { code, message, fields } }`.
  - List endpoints support `page`, `limit` (capped at `50`), `search`, `sort`, and resource-specific filters.
  - Security middleware: `helmet` (configured to allow iframe preview where appropriate in dev), strict CORS allowlist from `CORS_ORIGINS`, JSON body limit (`100kb`), custom recursive NoSQL operator sanitizer stripping `$` keys and `.` paths from `req.body`/`req.query`/`req.params`, mass-assignment prevention via Zod `.strict()` schemas, and `express-rate-limit` on `/api/v1/contact`.
  - Structured logging via `pino` and `pino-http` with per-request `X-Request-Id` and strict redaction of auth headers, cookies, passwords, tokens, and clinical fields.
  - OpenAPI 3.1 specification served at `/api/v1/docs` and `/api/v1/openapi.json` outside production only.

## 6. Design Tokens, Typography & Language
- **Colours**: hospital theme of teal, medical blue, green and white. Main Teal `#0F766E` (buttons, links; hover `#0B5F59`), Ink `#0B3C49` (text), Deep Teal `#06333A` (opening screen, hero, footer), Pale Mint `#F0F9F7`, Medical Blue `#0E6CB0`. Red `#B42318` is only for emergencies, errors and heart care.
- **Section colours**: `src/utils/tones.ts` holds teal, green, cyan, blue and red. Neighbouring cards differ; red stays for urgent or heart topics.
- **Homepage look**: pale mint background with teal outlined words. Space Grotesk for large titles (`--font-display`), Playfair Display for the welcome title (`--font-welcome`). Other pages keep the light design.
- **Language**: the website is in English only (owner's decision). All wording is in `src/locales/en/common.json`. Database text keeps its `{ en, te }` shape so nothing had to be migrated; `te` is not shown. The earlier Telugu wording is kept in `docs/archive/telugu-translations.json`. PDF slips still print patient names typed in Telugu.

## 7. DPDP Act 2023 & Legal Review Items (To Be Confirmed by Hospital Legal Adviser)
- This application is designed around data minimization, consent logging (`ConsentRecord` in upcoming phases), access/correction workflows, and auditability, but **does not claim legal compliance**.
- Before public launch, the hospital's legal adviser must review and supply:
  1. Official Privacy Policy and Terms of Use (English and Telugu).
  2. Consent wording for contact inquiries, appointment booking, patient testimonials, and clinical records under India's Digital Personal Data Protection Act, 2023 and its Rules.
  3. Data retention schedules for medical records, billing documents, and contact inquiries.
  4. Grievance Officer name and contact details for `HospitalSettings`.
  5. Verified hospital street address, official reception and emergency telephone numbers, ambulance helpline (if operated), and OPD hours.

## 8. Authentication: Database-Backed Sessions
- **Decision**: Sign-in uses a random opaque token in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production). Only its SHA-256 hash is stored, in the `Session` collection, and it expires after 7 days. This replaces the JWT access + rotating refresh token plan listed under Phase 3.
- **Rationale**: Client and API share one origin and one database, so sessions can be revoked immediately (sign-out, disabled account) without signing secrets or refresh rotation.
- Passwords are hashed with Node's built-in `scrypt`. Auth routes are rate-limited and reject requests from other origins.
- Self-registration only creates `patient` accounts. Phone and email are **not verified** until an SMS/email provider is configured, so clinical records must not be shown based on them alone.

---

## 9. Appointment Booking
- **No double booking**: a unique partial index on doctor, date and time covers every appointment that holds its slot. Booking and rescheduling are single atomic writes; the loser gets `409 SLOT_TAKEN`. Schedules are checked on the server.
- **Schedules** live in `DoctorAvailability`, separate from the doctor's public profile. Changing them keeps existing bookings and tells staff how many now fall outside the hours.
- **Payment**: the fee comes from the doctor's record. A slot is held for 15 minutes while paying online. An appointment is confirmed only after the Razorpay signature is checked and Razorpay itself reports the payment as captured, through either the browser return or the signed webhook. A payment that arrives after the slot has gone is marked `refund_due`. Refunds are made in the Razorpay dashboard and then recorded here.
- **Without Razorpay keys** only paying at the hospital is offered.
- **Live updates**: Socket.IO messages carry ids only; screens refetch through the API, which checks access again. This runs in one server process; several processes would need a Socket.IO adapter.
- **Medical reports** (PDF, JPG, PNG, up to 5 MB) are stored in MongoDB, checked by their content, and always served as downloads. They are not virus-scanned.

---

## 10. Departments
- **Content**: `server/src/content/departmentCatalog.ts` describes each speciality in general terms and makes no claim about this hospital. `npm run setup:departments` publishes it; staff edits always win afterwards.
- **Photos**: the supplied photos are licensed stock photographs, stored in `src/assets/images/departments` and labelled "Illustrative photo" on the website. Sources and licences are in `docs/image-credits.md` and on each department's page.
- **Uploads**: administrators replace a photo at `/admin/departments`, and must state whether it shows this hospital and that it may be used. The file is checked by its content, cropped to 16:9, re-encoded as WebP in two sizes (which removes camera data such as location) and stored in MongoDB. Removing it brings the stock photo back.
- **Switching off** a department hides it and its doctors from the website and from new bookings. Existing appointments stay.

## 11. Homepage, Public Pages and Live Queue
- **Content**: every section reads published content. Where nothing is published yet, standard items (ICU, Pharmacy, health checkups, gallery) appear as "To be confirmed" placeholders, never as facts.
- **Navigation bar** is clear over the homepage photo and turns deep teal after scrolling. Other pages always use deep teal.
- **Opening animation** (`src/features/home/Intro.tsx`) plays for about three seconds on each full load of `/`. It does not replay when moving between pages. A click or key press skips it, and it is off for visitors who ask for reduced motion.
- **Live OPD queue**: a token number is given when the desk checks a patient in. `/public/queue` returns tokens and counts only, never patient details. Changes arrive through Socket.IO, with a refresh every minute as a fallback.
- **Testimonials** can be published only when patient consent is recorded. **Gallery** items appear only after a photo is uploaded.
- **Lab reports**: `/lab-reports` needs a patient login and lists the files that patient attached. Reports issued by the hospital laboratory are not online yet.

## 12. Patient Care Features
- **Appointment assistant and hospital assistant** use fixed rules in the browser (`src/features/care/problems.ts`, `HelpWidgets.tsx`). They never diagnose, and what a visitor types is not sent or stored. The medical team should review the problem list and the emergency warning list before launch.
- **Checkup finder** uses only the ages and concerns saved on each package in the admin. A package without concerns is never suggested.
- **Journey tracker and own token** show only what the desk and doctor recorded.
- **Video visits** use a private https link that the doctor adds to the visit. There is no built-in video service.
- **Reminders** are in-app only. `reminderService.ts` checks every 30 seconds and claims each record before sending, so nothing is sent twice. SMS and WhatsApp need provider accounts and are not built.
- **Patient feedback** is accepted once per completed visit and stays hidden until approved.
- **Homepage** was shortened at the hospital's request. Emergency, assistant, queue, departments, doctors, packages, gallery and about have their own pages.
- The website stays English only, by the hospital's decision.
