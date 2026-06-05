# PRD - منصة إدارة المولدات الأهلية (Iraqi Generator Management Platform)

## Original Problem Statement
Build a complete, professional web platform for managing private (Ahli) generators in Iraq, fully Arabic RTL with the option for Iraqi dialect. Target users: generator owner, accountant, collection officer (Jabi), subscriber, technician, general manager. Required features: dashboards, subscribers, billing, collection (with offline + signature), maps, maintenance, fuel, multi-generators, subscriber app, notifications (SMS/WhatsApp/Email), reports, AI assistant, role-based permissions, security (audit log, backup, 2FA), Excel import/export, Google Sign-In, Light/Dark theme toggle (OS detection + LocalStorage).

## User Decisions (from ask_human)
- Tech stack: defaults — FastAPI + React + MongoDB (per the platform environment)
- AI provider: Claude Sonnet 4.5 with Emergent LLM Key
- Auth: Emergent-managed Google OAuth (with own Google OAuth as alternate, currently using Emergent)
- Notifications (SMS/WhatsApp): mocked — to be wired to Twilio/WhatsApp later
- Phase 1 scope: Dashboard, Subscribers, Billing, Payments, Google Login, Dark/Light, Excel I/O, AI Assistant. Maps/Offline/2FA/PWA deferred.

## Architecture
- Backend: `/app/backend/server.py` (FastAPI, single-file). Routes prefixed `/api`. Uses Motor (async MongoDB), bcrypt-less (Google auth only), openpyxl for Excel, emergentintegrations for Claude streaming.
- Frontend: React 19 + Tailwind + Shadcn/UI in `/app/frontend/src/`. RTL by default, sharp Swiss/industrial aesthetic with Tajawal + IBM Plex Sans Arabic fonts and Voltage Orange (#FF5E00) primary.
- Auth: Emergent Google OAuth → `/api/auth/session` creates user+session; session_token stored httpOnly cookie + DB.
- DB collections: `users`, `user_sessions`, `subscribers`, `generators`, `invoices`, `payments`, `fuel_logs`, `faults`, `complaints`, `ai_messages`.

## Implemented (2026-02-04)
- Login page with Google OAuth integration + theme toggle
- Dashboard with 8 KPIs, 7-day revenue trend, generator status pie, revenue breakdown
- Subscribers CRUD with search + Excel import + Excel export (RTL-formatted)
- Generators CRUD (3 demo seeded)
- Invoices: manual create, auto-generation per month (idempotent), PDF-style print, mark-as-paid via payment dialog
- Payments tracking (cash/card/wallet/bank)
- Field collection module with area filter and HTML5 canvas e-signature
- Maintenance/Faults CRUD with severity + status
- Fuel logs with auto-update of generator fuel level
- Complaints CRUD
- Reports page with charts (daily revenue, monthly debts), KPI cards, Excel export
- AI Assistant page with streaming Claude Sonnet 4.5 responses in Arabic + 3 preset contexts (fuel/revenue/fault prediction)
- Light/Dark theme: OS auto-detect + LocalStorage persistence + toggle button on login & header
- Demo seed endpoint `/api/dev/seed` (3 generators, 8 subscribers in Baghdad areas)
- 21/21 backend pytest cases passing

## Files of Note
- `/app/backend/server.py` — all endpoints
- `/app/backend/.env` — MONGO_URL, DB_NAME, EMERGENT_LLM_KEY
- `/app/frontend/src/App.js` — router with synchronous OAuth callback handling
- `/app/frontend/src/context/{AuthContext,ThemeContext}.jsx`
- `/app/frontend/src/pages/*.jsx` — 11 pages
- `/app/frontend/src/components/Layout.jsx` — RTL sidebar + header
- `/app/design_guidelines.json` — Swiss high-contrast technical theme
- `/app/memory/test_credentials.md` and `/app/auth_testing.md`

## Roles & Permissions (model-only, enforcement deferred)
admin / owner / accountant / collector / technician / subscriber — `users.role` set at first login (defaults to admin). UI is single-role for v1; role gating to be added in P1.

## Backlog
### P0 — soon
- Add role-based authorization on endpoints (only admin/owner can mass-seed, only collectors can post payments, etc.)
- Subscriber portal (phone login or invite link, view bills, file complaints, pay link)
- Notifications: Twilio SMS + WhatsApp Cloud API + Resend Email — currently MOCKED (no notifications send out)
- httpx async client in `/api/auth/session` to remove blocking `requests.get`

### P1
- Map view with Leaflet + subscriber pins + nearest-technician
- Offline-first collection (IndexedDB queue + later sync)
- 2FA (TOTP)
- Audit log for all mutating operations
- Auto backup (cron mongo dump)
- PWA install + service worker

### P2
- Multi-tenant (multiple generator owners on one platform)
- WhatsApp invoice broadcast templates
- Predictive ML model trained on operations data (replace LLM heuristics)
- Mobile native app for collectors

## Known Mocks / Limitations
- Notifications (SMS/WhatsApp/Email): NO real integration — toasts only
- Map page: not implemented in v1
- Offline mode: not implemented
- 2FA: not implemented
- PDF export: in-browser print dialog (not server-rendered PDF)
