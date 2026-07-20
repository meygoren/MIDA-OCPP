# Mida Power OCPP Platform

A self-contained OCPP 1.6 central system for Mida Power to monitor, manage, and diagnose EV
chargers in real time. First deployment/customer: **EN-SIT** (public bus operator, Italy).

See `CLAUDE.md` for the full project brief, scope decisions, and phase plan.

## Stack

- **Server:** Node.js, Express, `ws` (raw WebSocket, no Socket.io), `@supabase/supabase-js`
- **Client:** React (Vite), Tailwind CSS, Recharts, Lucide icons, react-router-dom
- **Database/Auth:** Supabase (Postgres + Auth)
- **Hosting:** Railway (two services: `ocpp-server`, `ocpp-frontend`)

## Repository layout

```
server/   Express + ws backend, OCPP message handling, REST API
client/   React + Vite dashboard
```

## Getting started

### 1. Supabase

1. Create a new Supabase project.
2. Open the SQL editor and run `server/db/schema.sql` once.
3. Copy the project URL, `anon` key, and `service_role` key.
4. In Supabase Auth settings, disable public signup (accounts are created from the app's
   Accounts page by an admin).
5. Create your first admin account manually: sign the user up via the Supabase Auth dashboard (or
   the Supabase JS admin API), then insert a matching row into `profiles` with `role = 'admin'`.

### 2. Server

```bash
cd server
cp ../.env.example .env   # fill in SUPABASE_URL / SUPABASE_SERVICE_KEY / PORT
npm install
npm start
```

The server listens on `PORT` (default 3000), serving the REST API and accepting OCPP 1.6
WebSocket connections on `ws://localhost:3000/ocpp/:chargePointId`.

### 3. Client

```bash
cd client
cp ../.env.example .env   # fill in VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_API_URL
npm install
npm run dev
```

### 4. Point a charger at the server

Configure the charger's OCPP backend URL to:
```
wss://<your-server-domain>/ocpp/<chargePointIdentifier>
```
`chargePointIdentifier` becomes the `charger_id` in the `chargers` table — it's created
automatically on first `BootNotification`.

## Deploying (Railway)

1. Push this repo to GitHub.
2. Create a Railway project connected to the repo.
3. Add two services:
   - `ocpp-server`: root directory `server`, start command `npm start`
   - `ocpp-frontend`: root directory `client`, build command `npm run build`, serve `dist/`
4. Set environment variables (see `.env.example`) in each service's Railway dashboard.
5. Railway provides a `.railway.app` domain per service — use the server's domain for the
   charger-facing WebSocket URL and `VITE_API_URL`.

## Phase status

Phase 1 (core platform: chargers connect, all OCPP data recorded, dashboard, accounts) is built.
Phase 2 (remote commands, firmware push, OCPP config UI, offline email alerts) is not yet started —
see `CLAUDE.md` for the full phase plan.
