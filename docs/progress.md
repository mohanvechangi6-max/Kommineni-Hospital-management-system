# Project Progress — Kommineni Super Speciality Hospital

## Completed Phases
- **Phase 0**: Workspace inspection, architecture decisions (`docs/decisions.md`), RBAC specification (`docs/permissions.md`), deployment runbook (`docs/deployment.md`), and visual asset credit register (`docs/image-credits.md`).
- **Phase 1**: Full-stack foundation (`server/src/` + `src/`), MongoDB/Mongoose replica-set connection, public content models and `/api/v1` endpoints, rate-limited persistent contact API, OpenAPI docs (non-production), demo seed with production guardrails, design system tokens, English/Telugu i18n with automated key-parity test, complete homepage with varied section compositions, companion notice routes for future phases, and Vitest + Supertest integration suite.

- **Phase 3 (partial)**: Patient registration, sign-in, sign-out and account page (`/register`, `/sign-in`, `/account`) with database-backed sessions. Staff access is given from `/admin/staff`. Password reset, phone/email verification, audit log and portal shells are still to do.
- **Phase 4 (partial)**: Doctor availability and leave dates, the seven-step booking at `/book-appointment`, online payment through Razorpay (offered only when its keys are set), approval, rescheduling, cancellation, PDF slips, private report upload, live updates and in-app notifications, the doctor screen at `/doctor`, `/admin` for appointments, doctor timings, enquiries, departments, doctors, packages, facilities and hospital details. SMS/email reminders, automatic refunds are still to do.
- **Phase 2 (partial)**: Departments gallery with search and filters, a page for each department at `/departments/:slug`, department photo upload and switching departments on or off in `/admin/departments`.
- **Public website**: full homepage plus pages for About, Departments, Doctors and profiles, Facilities, Health Packages, Articles, Gallery, Patient information, Contact and Lab reports; live OPD queue with token numbers; admin screens for gallery, articles and patient feedback. English only.
- **Patient care features**: emergency panel, appointment assistant, own OPD token, journey tracker, checkup finder, health locker, video visits by private link, medicine and follow-up reminders (in-app), second opinion and blood requests, donor list, camps and events, daily health tip, verified feedback, hospital assistant.
- Demo records are shown only in development with `AUTO_SEED_DEMO=true`.

## Upcoming Phases
- **Phase 2**: Remaining public pages (FAQ, Careers, reviewed Privacy Policy and Terms) and moderated feedback form.
- **Phase 3**: Authentication (JWT access + rotating HttpOnly refresh cookies, reuse detection), CSRF, sessions, RBAC enforcement, CLI Super Admin bootstrap, staff invite flow, audit log, portal shells.
- **Phase 4**: Availability, transactional slot booking (`409 SLOT_TAKEN`), patient & doctor portals, in-app notifications, Socket.IO base.
- **Phase 5**: Reception, patient registration with duplicate detection, walk-ins, waiting-room token display.
- **Phase 6**: Laboratory (separate upload/verify/publish workflow) and Pharmacy (FEFO batch dispensing, stock movements).
- **Phase 7**: Billing, integer-paise invoices, Razorpay server verification & idempotent webhooks, refunds, bilingual PDF receipts.
- **Phase 8**: Wards, atomic bed assignment, admissions/transfers/discharges, nursing vitals/notes, emergency workflow, operation theatre scheduling.
- **Phase 9**: Admin analytics (date-range database queries), CMS publishing/verification, permissions UI, email/SMS provider adapters, scheduled reminders.
- **Phase 10**: Security review, performance & accessibility audit, human Telugu clinical/legal verification, production deployment & backup restore drill.
