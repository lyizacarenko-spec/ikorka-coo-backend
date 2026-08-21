# ikorka-coo-backend

Standalone API for the COO panel (`ikorka-coo` frontend). Deliberately
**not** connected to `task-dashboard-backend` — own Railway service, own
Postgres database, own PINs. Nothing here is shared with
`ikorka-sysadmin` / `ikorka-luiza` / `task-dashboard`.

## Stack
- Node.js + Express (`server.js`)
- PostgreSQL, access via `pg` (`Pool`, connection string from `DATABASE_URL`)
- Deploy: Railway, auto-deploy on push to `main`
- Schema: `schema.sql` — run manually once via Railway → Postgres → Data
  (not applied automatically on deploy)

## Auth
No login/password — PIN in the `x-pin` header on every request, three
PINs all get identical full read/write access (this is a small tool for
a handful of trusted people, not a role-restricted system):
- `COO_PIN`
- `OWNER_PIN`
- `EVGENIYA_PIN`

All three are env vars on Railway — never hardcoded.

## Tables
- `coo_daily_tasks` (id, text, done, completed_at, created_at)
- `coo_assigned_tasks` (id, title, from_user, status, started_at,
  finished_at, report, created_at) — `report` is free-text notes,
  editable regardless of status

## Endpoints (all under `/api`)
- `POST /login`
- `GET/POST /daily-tasks`, `PATCH/DELETE /daily-tasks/:id`
- `GET/POST /assigned-tasks`, `PATCH/DELETE /assigned-tasks/:id`
- `GET /health`

## Setup on Railway
1. New Railway project (or new service within an existing project) →
   deploy from this GitHub repo.
2. Add a Postgres database to the **same service/project**, but do not
   reuse the database from any other Railway project — `DATABASE_URL`
   should point only at this new one.
3. Set `COO_PIN`, `OWNER_PIN`, `EVGENIYA_PIN` in Variables.
4. Run `schema.sql` once via Railway → Postgres → Data.
