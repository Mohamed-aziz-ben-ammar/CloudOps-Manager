# CloudOps Manager: web frontend

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · TanStack Query · Motion · Recharts · React Hook Form + Zod · Radix primitives.

> **Verification status:** this code was written without access to `npm`, a database or a running backend.
> It has only been checked with a TypeScript *syntax* parse, an `@/` import-resolution check and an
> unused-import check. It has **not** been type-checked, linted, built or run. Follow "First run" below
> and fix anything the compiler reports before relying on it.

## First run

```bash
cd web
cp .env.example .env.local        # API_BASE_URL defaults to http://localhost:4000
npm install                       # package-lock.json predates the new dependencies and will be updated
npm run typecheck && npm run lint && npm run build
npm run dev                       # http://localhost:3000   (backend must run on API_BASE_URL)
```

Before coding against Next 16.4.5, read the docs shipped in `node_modules/next/dist/docs/` as `AGENTS.md` asks.
If `npm install` reports peer-dependency conflicts for a package, install its latest version
(`npm i <package>@latest`) rather than forcing the pinned range.

| Variable | Where | Purpose |
|---|---|---|
| `API_BASE_URL` | server only | NestJS base URL. Never use `NEXT_PUBLIC_`: the browser never talks to the API directly. |

## Architecture

- **BFF proxy (`app/bff/**`)**: the browser calls `/bff/*`; a route handler adds `Authorization: Bearer …` from an
  **httpOnly, SameSite=Lax** cookie and forwards to the API. The JWT is never readable by JavaScript and the
  backend needs no CORS configuration (it currently has none). Mutating calls require an `x-cloudops-client`
  header as CSRF defence in depth. A 401 from the API clears the cookie.
  - `POST /bff/auth/login`, `POST /bff/auth/logout`, `GET /bff/auth/session` (validates via `GET /users/profile`).
- **`proxy.ts`**: optimistic redirect to `/login` when the cookie is missing (Next 16 name for middleware).
- **`lib/api`**: one typed client (`client.ts`), contracts (`types.ts`) and per-module endpoints (`endpoints.ts`),
  including normalisers for the backend's three different list envelopes.
- **`lib/permissions.ts`**: role capabilities. Entries are marked *backend* (mirrors `@Roles`) or *policy* (not enforced by the backend).
- **`features/*`**: dashboard, projects, environments, servers, applications, alerts, metrics, team, settings.
- **`components/ui`**: design-system primitives; tokens live in `app/globals.css` (light + dark, `oklch`).

## Pages → API

| Page | Endpoints |
|---|---|
| `/` Overview | `GET /dashboard/summary`, `/dashboard/metrics`, `/dashboard/filters`, `GET /environments/:id/alerts` |
| `/projects`, `/projects/:id` | `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id`, members `GET/POST/DELETE /projects/:id/members`, `GET /users` (Admin) |
| `/environments`, `…/environments/:envId` | `GET/POST/PATCH/DELETE /projects/:id/environments[/:envId]` |
| `/servers`, server detail | `GET/POST/PATCH/DELETE /environments/:envId/servers[/:id]` |
| Server → Applications | `GET/POST/PATCH/DELETE /servers/:id/applications[/:id]` |
| Server → Thresholds | `GET/PUT /environments/:envId/servers/:id/alert-thresholds` |
| Server → Metrics | `GET/POST …/metrics`, `GET …/metrics/latest` |
| `/alerts` | `GET /environments/:envId/alerts[/:id]`, `PATCH …/:id/resolve` |
| `/team` (Admin), `/settings` | `GET/POST /users`, `PATCH /users/profile` |

Not wired: `GET /environments/:envId/servers/:serverId/metrics/:idMetric` (single sample by id; the list already shows every field).

## Backend findings (nothing was changed in the backend)

1. **Projects, environments and team-assignment endpoints have no guards**: any caller, even unauthenticated, can read and write them. The UI hides actions by role, but the backend is not enforcing it. Add `JwtAuthGuard`/`RolesGuard`.
2. **Viewers get 403 on every `/servers` route**, so they cannot list servers; the server page degrades to a read-only view reached via alert links.
3. **No cross-environment alert list**; the dashboard returns only counts. The UI fans out one request per environment (capped at 20 on the dashboard).
4. **`GET /users` is Admin-only and has no search**, so adding team members is Admin-only and loads at most 100 users.
5. **Environment names are not unique in the DB** (no unique index found in the migrations); the UI prevents duplicates client-side.
6. Thresholds: no reset endpoint, and `critical` is required whenever a metric is saved. The evaluator never creates `Info` alerts.
7. Dashboard metrics are aggregated across the whole scope (no per-server series); empty buckets are omitted by the API, so the charts show gaps.
8. `.gitignore` had `.env*`; a `!.env.example` exception was added so the template can be committed.
9. JWT lasts 1 day with no refresh endpoint: users sign in again after expiry.
