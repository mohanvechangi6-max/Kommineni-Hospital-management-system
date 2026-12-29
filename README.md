# Kommineni Super Speciality Hospital — Web & Management Platform

Official hospital website and management platform built on Node.js, Express, MongoDB (Mongoose), React, Vite, and Tailwind CSS.

## Quick Start (Development)

```bash
npm install
npm run dev
```

The development server starts on `http://localhost:3000`. If `MONGODB_URI` is not set in `.env`, a local MongoDB replica set boots automatically via `mongodb-memory-server` and seeds clearly labelled demo content (`isDemo: true`) for development verification.

## Available Commands (run from project root)

- `npm run dev` — Start Express API + Vite dev server on port 3000
- `npm run demo` — Try every feature with labelled sample doctors on port 3001 (set `DEMO_PORT` for another port). Uses its own `kommineni_demo` database, never the real one. `npm run demo:set-role -- <mobile number> [role]` gives a demo account a role
- `npm run build` — Build production client bundle (`dist/`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm test` — Run Vitest + Supertest integration tests
- `npm run set-role -- <mobile number> [role]` — Give a registered account a staff role (default `super_admin`). Admins manage content, appointments and enquiries at `/admin`
- `npm run setup:departments` — Publish the hospital's 27 departments with their stock photos. Safe to run again: it never changes a department that staff has edited or switched off
- `npm run setup:facilities` — Publish the hospital's 8 confirmed facilities with illustrative photos. Safe to run again: for a facility that already exists it only refreshes the supplied stock photo
- `npm run seed:demo` — Seed demo content into `MONGODB_URI` (refuses to run in production)

## Documentation

- `docs/decisions.md` — Architecture and design decisions
- `docs/progress.md` — Phase-by-phase build status
- `docs/permissions.md` — Role and permission matrix
- `docs/deployment.md` — Production deployment and go-live checklist
- `docs/image-credits.md` — Visual asset credits and photography checklist
- `GET /api/v1/docs` — Interactive OpenAPI documentation (non-production only)
