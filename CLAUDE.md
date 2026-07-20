# Project Brief: Mida Power OCPP Platform

This is the living CLAUDE.md for this repository. It started as the original project brief pasted
into a new Claude Code chat, and has been updated in place to reflect decisions made and work
completed. Treat it as the source of truth for scope, conventions, and phase status going forward.

---

## What This Project Is

The **Mida Power OCPP Central System** — a web-based platform that lets Mida Power monitor,
manage, diagnose, and remotely control EV chargers in real time, for their own customers.

The chargers themselves are manufactured/sold by **Primecom Technologies LLC**; Mida Power is
standing up its own independently-run OCPP central system to operate them for its customers. This
is an internal operations tool for Mida Power staff — not a customer-facing storefront.

**First deployment / first customer:** **EN-SIT** (spelled with a dash) — a public bus operator in
Italy, using Primecom-manufactured EV chargers to recharge its electric buses. The customer
switcher in the UI supports multiple customers later, but ships with just EN-SIT enabled today.

The platform must be:
- Functional and reliable above all else
- Clean and easy to use with minimal training
- Dark-themed (technical operations dashboard, not a marketing site)
- Built in phases — start simple, expand later
- Buildable and maintainable with AI assistance (non-technical team)

---

## Brand Reference (resolved)

- **Company:** Mida Power
- **Logo:** blue/lime-green swirl mark + "MiDA" wordmark, provided by the user. The exact source
  file wasn't retrievable as a raster asset in the build environment, so `client/src/assets/`
  currently ships a CSS/SVG placeholder wordmark using the colors below — **drop the real logo
  file in as `client/src/assets/mida-logo.png` (or `.svg`) and update the `<img>` references in
  `Sidebar.jsx` and `Login.jsx`** when you have it.
- **Primary accent (blue):** `#1B75BB` — sampled from the logo; adjust if the official brand guide
  specifies an exact value.
- **Secondary accent (lime green):** `#A4CE3E` — used sparingly (active-nav indicator, small
  highlights), not as a dominant dashboard color.
- **Font:** Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif
- **First customer / tenant:** EN-SIT (Italian public bus operator)

Dark-theme operations dashboard — not a light marketing site.

---

## Tech Stack — Use Exactly This

### Backend
- **Runtime:** Node.js (v20+)
- **WebSocket Server:** `ws` npm package (for OCPP connections)
- **HTTP Server:** Express.js
- **Language:** JavaScript (no TypeScript — keep it AI-friendly)

### Database
- **Provider:** Supabase (PostgreSQL, managed, free tier to start)
- **Client:** `@supabase/supabase-js`
- Used for: charger records, session history, message logs, user auth, issue tracking

### Frontend
- **Framework:** React (Vite)
- **Styling:** Tailwind CSS
- **Theme:** Dark mode only
- **Charts:** Recharts (only where actually needed — meter data graphs)
- **Icons:** Lucide React
- **Router:** react-router-dom

### Auth
- **Provider:** Supabase Auth (email + password)
- Internal use only — no public signup
- Admins create user accounts manually from inside the app (Accounts page)
- REST API auth model: the browser holds the Supabase session JWT and sends it as
  `Authorization: Bearer <token>` on every API call. Express middleware
  (`server/middleware/requireRole.js`) verifies the token against Supabase
  (`supabase.auth.getUser(token)`), loads the matching `profiles` row for `role`, and attaches
  `req.user` / `req.profile`. `requireAdmin.js` is a thin wrapper requiring `role === 'admin'`.

### Hosting
- **Platform:** Railway.app — one project, two services: `ocpp-server` (Node WS+Express) and
  `ocpp-frontend` (Vite build). Auto-deploys from GitHub on every push.

### Version Control
- GitHub repository `mida-ocpp` (formerly referred to as `mida-power-ocpp` in planning). Two
  folders: `/server` and `/client`.

### Never
- Do not use TypeScript, Socket.io, or an ORM
- Do not add fleet/logistics/billing features
- Do not add public-facing signup or registration
- Do not add unnecessary npm packages

---

## Database Schema

The full schema lives in `server/db/schema.sql` — run it once against a Supabase project's SQL
editor. It matches the tables described below exactly: `chargers`, `sessions`, `meter_values`,
`ocpp_logs`, `firmware_updates`, `customers` (seeded with `en-sit`), `profiles`, `charger_assignments`,
`issues`, `issue_settings`, `notifications`, plus one addition — **`rfid_tags`**
(`id_tag`, `label`, `status`, `customer_id`, `notes`), added because the brief's own "RFID Tags"
nav page and `routes/rfid.js` need somewhere to persist tags, and no table for that existed in the
original schema list. `Authorize` still accepts every tag in Phase 1 — this table is a
reference/record-keeping list, not an enforced allowlist. No other tables — no vehicles, fuel logs,
expenses, incidents, schedules, employees, legal, billing/tariffs, or fleet assets.

---

## OCPP 1.6 Message Map

### Incoming (charger → server), all handled in `server/ocpp/messages/`
`BootNotification`, `Heartbeat`, `StatusNotification`, `StartTransaction`, `StopTransaction`,
`MeterValues`, `Authorize` (accepts all tags — Phase 1, no restriction), `FirmwareStatusNotification`,
`DataTransfer` (logs + replies Accepted). `DiagnosticsStatusNotification` is logged generically by
`ocpp/handler.js` (status log only, no dedicated file, per the brief's message map).

### Outgoing (server → charger) — **Phase 2, built**
`RemoteStartTransaction`, `RemoteStopTransaction`, `Reset`, `UpdateFirmware`, `GetConfiguration`,
`ChangeConfiguration`, `GetDiagnostics`, `UnlockConnector`, `ClearCache` — one module each under
`server/ocpp/commands/`, all built on the shared `sendCommand.js` helper (send + await CallResult
via `state/pendingCalls.js`, 30s timeout). Exposed to the dashboard via `routes/commands.js`
(admin/operator only; operators are further scoped to their `charger_assignments`).
`UpdateFirmware` additionally inserts a `firmware_updates` row (`status: 'pending'`) before
sending — `FirmwareStatusNotification` then updates that row as progress comes in.

---

## WebSocket Connection Logic

Chargers connect via WebSocket to `wss://your-server.railway.app/ocpp/{chargePointIdentifier}`.
- `state/connections.js` holds a `Map<chargePointId, ws>`, kept separate from DB state
- `Sec-WebSocket-Protocol` header must be echoed back as `ocpp1.6`
- Message format is always `[2, id, action, payload]` (Call), `[3, id, payload]` (CallResult),
  `[4, id, errorCode, description, {}]` (CallError)
- `crypto.randomUUID()` for message IDs
- Every command send awaits its CallResult via `state/pendingCalls.js` (a `Map<messageId, {resolve,
  reject}>`) with a 30s timeout — populated by `sendCommand.js`, drained by `ocpp/handler.js` when
  the matching CallResult/CallError arrives
- Every incoming and outgoing message is logged to `ocpp_logs`

### StatusNotification connector statuses
`Available`, `Preparing`, `Charging`, `SuspendedEV`, `SuspendedEVSE`, `Finishing`, `Reserved`,
`Unavailable`, `Faulted`. Mapped to the simplified `chargers.status` enum
(`online | offline | charging | faulted`) with "latest wins": `Charging`→`charging`,
`Faulted`→`faulted`, anything else while connected→`online`.

### Heartbeat Timeout
If a charger hasn't sent a heartbeat in 90 seconds, mark it `offline`. Checked on a `setInterval`
every 30 seconds in `index.js`, which also fires `services/alertService.js` on the offline
transition (no-op if `SENDGRID_API_KEY` isn't set).

---

## Dashboard UI — Design Rules

Dark-theme internal operations dashboard. Not a marketing site. No emojis, no marketing language.

```css
--bg-primary: #0f1117
--bg-secondary: #1a1d27
--bg-tertiary: #22263a
--border: #2e3347
--text-primary: #f1f5f9
--text-muted: #8892a4
--accent: #1B75BB          /* Mida Power blue, sampled from logo */
--accent-secondary: #A4CE3E /* Mida Power lime green, used sparingly */
--status-online: #47a141
--status-charging: #3b82f6
--status-faulted: #ef4444
--status-offline: #6b7280
--warning: #f59e0b
```

- Sidebar navigation on the left (collapsible, mobile drawer); main content on the right
- Max content width 1280px centered; cards `border-radius: 12px`, subtle borders
- Every screen should answer: "What is happening with my chargers right now?"

### Left Sidebar Nav (all 9 items + Accounts for admins — full nav, Phase 1 + 2 both built)

```
Dashboard    →  /              (charger grid overview)
Sessions     →  /sessions      (session history table)
Logs         →  /logs          (raw OCPP message log)
RFID Tags    →  /rfid          (RFID tag management)
Issues       →  /issues        (basic issue tracking, badge for open count)
OCPP Config  →  /ocpp-config   (GetConfiguration / ChangeConfiguration UI)
Export Data  →  /export        (CSV export)
Customers    →  /customers     (simple tenant/CRM list)
Settings     →  /settings

Admin-only:
Accounts     →  /accounts      (create/manage user accounts)
```

Do not add any other tabs (Charge Trucks, Billing, Truck Map, Fleet & Assets, etc. — see
"Explicitly Do NOT Build" below).

### Customer Switcher
Pill dropdown at top of sidebar, ships with one entry:
```js
export const CUSTOMERS = [{ id: 'en-sit', label: 'EN-SIT', color: '#1B75BB' }];
```

### Roles
`admin` (full access + user management), `operator` (all pages + commands, no user management),
`viewer` (view-only). No other roles.

### Status Badge Colors
Online/Available green `#47a141`, Charging blue `#3b82f6`, Faulted red `#ef4444`, Offline gray
`#6b7280`, Preparing/Finishing amber `#f59e0b`.

---

## Page Status

| Page | Route | Status |
|---|---|---|
| Login | `/login` | built |
| Dashboard | `/` | built — stat cards + ChargerCard grid, 10s polling |
| Charger Detail | `/charger/:id` | built — all 6 tabs (Overview, Sessions, Meter Data, Config, Logs, Firmware) plus the Command Panel (Reboot/Remote Start/Stop/Unlock Connector/Get Config/Push Firmware), each with a confirm modal and an Accepted/Rejected/Timeout result. |
| Sessions | `/sessions` | built — table + filters + CSV export button |
| Logs | `/logs` | built — table, expandable JSON payload, filters |
| RFID Tags | `/rfid` | built — simple CRUD |
| Issues | `/issues` | built — ticket list + `issue_settings` alert config |
| OCPP Config | `/ocpp-config` | built — charger picker + GetConfiguration/ChangeConfiguration table |
| Export Data | `/export` | built |
| Customers | `/customers` | built — simple CRM, no billing |
| Accounts | `/accounts` | built — admin-only, create users, assign roles + charger access |
| Settings | `/settings` | built — basic app settings |

---

## Explicitly Do NOT Build

No Energy Forward, Billing, Charge Trucks, Truck Map, Vehicles/VINs, Fleet & Assets, Schedules,
Fuel & Mileage, Expenses, Employees, Legal, Incidents (separate from Issues), or a "driver"/"lawyer"
role. Those belonged to a different, trucking-fleet product. If billing or fleet-management
features are requested later, treat that as a new explicitly-requested phase.

---

## Environment Variables

See `.env.example` at repo root. Never commit `.env`.

---

## Phase Build Plan

### Phase 1 — Core Platform (this build)
- [x] WebSocket server accepting OCPP 1.6 connections on `/ocpp/:chargePointId`
- [x] Handle: BootNotification, Heartbeat, StatusNotification, StartTransaction, StopTransaction,
      MeterValues, Authorize, FirmwareStatusNotification, DataTransfer
- [x] Save all data to Supabase (schema in `server/db/schema.sql`)
- [x] REST API: chargers, sessions, logs, rfid, issues, customers, admin (accounts), me, export,
      notifications
- [x] React frontend: Login, Dashboard, Charger Detail (Overview tab), Sessions, Logs, RFID Tags,
      Issues, Export, Customers, Accounts, Settings
- [x] Sidebar with customer switcher (EN-SIT) and Phase 1 nav
- [ ] Deploy to Railway — requires the user's Railway/Supabase credentials, not done from this
      environment

**Done when:** a physical charger can connect, shows online in the dashboard, and an admin can
create a new user account and assign it charger access.

### Phase 2 — Remote Control & Diagnostics (built)
- [x] `server/ocpp/commands/` + `sendCommand.js` helper + `routes/commands.js`
- [x] RemoteStartTransaction / RemoteStopTransaction / Reset from the dashboard (`CommandPanel.jsx`)
- [x] UpdateFirmware (OTA), firmware update history tab
- [x] GetConfiguration / ChangeConfiguration UI (`OcppConfig.jsx` + the Charger Detail Config tab,
      nav item re-added)
- [x] Full Logs page raw OCPP viewer (already built in Phase 1; also on the Charger Detail Logs tab)
- [ ] Email alert when a charger goes offline (SendGrid) — `alertService.js` is wired into the
      heartbeat sweep and the Issues alert flow; still needs a configured `SENDGRID_API_KEY` to
      actually send (no-ops until then)
- [ ] GetDiagnostics and ClearCache have command modules + REST endpoints but no dedicated UI
      buttons yet — the brief's Command Panel spec only calls for the other six; add buttons if
      the user asks for them

**Done when:** you can reboot a charger and push a firmware update from the browser — both work.

### Phase 3+ (defer — do not build unless explicitly asked)
Additional customers beyond EN-SIT, billing/cost tracking, fleet/vehicle/logistics management,
OCPP Smart Charging / load balancing, OCPP 2.0.1 upgrade.

---

## Claude Code Behavior Rules for This Project

### Always
1. Build the simplest version that works first (Phase 1 before Phase 2)
2. Use the exact tech stack listed above — do not substitute libraries
3. JavaScript only, no TypeScript
4. Keep OCPP logic in `/server/ocpp/`, organized by message type
5. Keep in-memory connection state separate from the database
6. Use `async/await` throughout
7. Log every incoming/outgoing OCPP message to `ocpp_logs`
8. Validate a charger's WebSocket connection exists before sending any command
9. Always return a meaningful error to the UI on command failure/timeout
10. Use Tailwind utility classes — no custom CSS unless unavoidable

### Never
No TypeScript, no Socket.io, no ORM, no fleet/logistics/billing features, no emojis in the UI, no
marketing language, no public signup/registration. Don't invent Mida Power branding details beyond
what's recorded above — ask the user if something new is needed.

### When Unsure
Make it simpler, log more, and stay closer to what the current phase requires.

---

## Final Operating Principle

This platform exists so Mida Power staff can answer, for EN-SIT (and future customers):
```
Are all my chargers online right now?
Which chargers are actively charging?
Which chargers have faults?
What happened during a specific charging session?
How do I push a firmware update to a charger in the field?
How do I reboot a charger remotely?
What is the raw OCPP log for this charger?
Who has an account on this platform, and which chargers can they see?
```
Every feature built should directly support one of those questions. If it doesn't, defer it.
