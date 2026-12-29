# Deployment & Operations Runbook — Kommineni Super Speciality Hospital

## 1. Target Production Topology
- **Web Client**: Static Vite production bundle (`dist/`) deployed on Vercel, Render, or served via CDN, or co-hosted on sibling subdomains (`www.komminenihospital.example` and `api.komminenihospital.example`) to simplify `SameSite` cookie and CORS security in Phase 3+.
- **API & WebSocket Server**: Node.js LTS on Render (or equivalent always-on container service — **must not sleep**, so Razorpay webhooks, reminders, and Socket.IO queue updates are never missed).
- **Database**: MongoDB Atlas M10+ (replica set enabled by default, automated daily snapshots, TLS in transit, encryption at rest).

## 2. Required Production Environment Variables
- `NODE_ENV=production`
- `PORT=3000`
- `APP_URL=https://<your-domain>`
- `CORS_ORIGINS=https://<your-frontend-domain>`
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority`
- `LOG_LEVEL=info`
- Additional secrets added in Phases 3, 6, 7, 9: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, Cloudinary credentials, SMTP/SMS credentials.

## 3. Health & Readiness Endpoints
- **Liveness**: `GET /health` — returns `200 OK` when the Express process is alive.
- **Readiness**: `GET /ready` — returns `200 OK` only when MongoDB is connected (`readyState === 1`); returns `503 Service Unavailable` otherwise.

## 4. Database Indexes & First Admin
- Mongoose schemas define explicit indexes (`slug`, `{ status, isDemo, displayOrder }`, `{ createdAt }`). Run index sync during deployment verification.
- Demo seeding (`npm run seed:demo`) is strictly blocked when `NODE_ENV=production`.
- First Super Admin CLI bootstrap script will be added in Phase 3 (`server/src/scripts/createSuperAdmin.ts`) — no default admin password is ever hardcoded.

## 5. Graceful Shutdown & Error Scrubbing
- Server listens for `SIGINT` and `SIGTERM`, stops accepting new connections, closes Mongoose cleanly, and exits with status `0`.
- Structured `pino` logs redact authorization headers, cookies, tokens, passwords, and clinical payloads.

## 6. Backups, Restore & Rollback (Go-Live Checklist)
- Enable MongoDB Atlas continuous backups with point-in-time recovery.
- Quarterly restore drill: restore snapshot into staging cluster, verify collection counts and critical indexes, verify `/ready` and smoke tests.
- Rollback: redeploy previous immutable container/build tag; never run destructive schema drops during releases.
- Before public go-live:
  - Replace all `isDemo` records with admin-verified published hospital data.
  - Populate `HospitalSettings` with verified address, reception phone, emergency phone, OPD hours, and map URL.
  - Replace illustrative photography with licensed/owned hospital photographs and update `docs/image-credits.md`.
  - Complete legal review of Privacy Policy, Terms of Use, DPDP Act 2023 consent copy, and Telugu clinical/legal translations.
