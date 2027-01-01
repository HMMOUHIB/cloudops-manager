# CloudOps Manager

Full-stack platform to manage **projects, teams, servers, applications, monitoring, alerts and incidents** (academic project: NestJS + Next.js + PostgreSQL). Developed individually.

> **Monitoring data is simulated.** Metrics come from a deterministic generator (labelled "Simulated metrics" in the UI), not from real machines. The source is a replaceable `MetricsProvider`.

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS 4, SWR, Recharts; three.js scenes, own 3D icon set, dark and light themes |
| Backend | NestJS 12, TypeScript, REST, Swagger/OpenAPI, class-validator |
| Data | PostgreSQL 17, Prisma 7 (14 models) |
| Security | JWT (httpOnly cookie), Guards + role metadata, resource scoping, bcrypt, CSP with nonce, HSTS, same-origin check, rate limit |
| Tests | Jest (unit + e2e on a real database), React Testing Library |
| Delivery | Docker, Docker Compose, GitHub Actions |

## Live and deployed

| Where | What | State |
|---|---|---|
| [first-nest-js.vercel.app](https://first-nest-js.vercel.app) | Next.js on Vercel, API on Render, PostgreSQL on Aiven | online (the API sleeps when idle: the first request can take about a minute) |
| AWS, us-east-1 | 2 EC2 in two zones behind a load balancer, Auto Scaling, RDS PostgreSQL | deployed and tested on 1 January 2027, then removed to stop the cost; [scripts](deploy/aws/README.md) rebuild it |

## Quick start (no Docker needed - this is the path that was executed and verified)

Requirements: Node.js 22+, npm 10+.

```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` for local use:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/cloudops
DATABASE_URL_TEST=postgresql://postgres:postgres@localhost:5433/cloudops_test
JWT_SECRET=<at least 32 random characters>
ADMIN_PASSWORD=<choose one>      DEMO_PASSWORD=<choose one>      SEED_DEMO_DATA=true
```

Then, in separate terminals:

```bash
npm run dev:db        # embedded PostgreSQL on :5433 (data kept in ./.pgdata)
npm run db:migrate    # apply migrations
npm run db:seed       # administrator + demo data (safe to re-run)
npm run dev:api       # API  http://localhost:4000   Swagger http://localhost:4000/api/docs
npm run dev:web       # Web  http://localhost:3000
```

### With Docker

```bash
cp .env.example .env   # replace every CHANGE_ME
docker compose up -d --build
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). The two images were built and run on AWS on 1 January 2027; the Compose stack itself has not been run yet.

## Demo accounts

Created by the seed (`SEED_DEMO_DATA=true`). Passwords are the values you put in `.env`.

| Email | Role | Password | Sees |
|---|---|---|---|
| `ADMIN_EMAIL` (default `admin@cloudops.local`) | ADMIN | `ADMIN_PASSWORD` | everything + user administration |
| `devops@cloudops.local` | DEVOPS | `DEMO_PASSWORD` | E-Commerce Platform (team Platform Engineering) |
| `sara.devops@cloudops.local` | DEVOPS | `DEMO_PASSWORD` | E-Commerce Platform + Internal Analytics |
| `viewer@cloudops.local` | VIEWER | `DEMO_PASSWORD` | E-Commerce Platform, read-only |
| `omar.viewer@cloudops.local` | VIEWER | `DEMO_PASSWORD` | Internal Analytics + Legacy Portal (direct assignment), read-only |

People can also create their own account on `/signup` when `ALLOW_REGISTRATION=true`. Such an account is always a VIEWER and sees nothing until an administrator adds it to a team or a project.

## Interface

- `/` is the public page for visitors and the dashboard once signed in.
- The 3D objects are modelled in code (`apps/web/src/three/models.ts`). The pictures of `apps/web/public/art` are rendered from the same models in Blender (`apps/web/scripts/art/README.md`).
- Sign-in and sign-up share one layout (`apps/web/src/app/(auth)/layout.tsx`): the picture and the form change without a page load. The movement is described in `apps/web/src/components/auth/choreography.ts`.
- three.js is loaded only by pages that show a scene. Scenes stop off screen, draw a single still frame with "reduce motion", and the pages stay usable without WebGL.

## Roles and permissions

The backend enforces everything (`RolesGuard` + resource scoping); the UI only hides controls.

| Capability | ADMIN | DEVOPS | VIEWER |
|---|---|---|---|
| Users and roles, teams, projects, assignments | manage | read (own scope) | read (own scope) |
| Environments, servers, applications, alert rules | manage | manage (own scope) | read (own scope) |
| Take a monitoring sample, acknowledge / resolve alerts | yes | yes (own scope) | no |
| Open / update / comment / change status of incidents | yes | yes (own scope) | read only |
| Dashboard, monitoring history | all data | own scope | own scope |
| Own profile (name, password) | yes | yes | yes |

"Own scope" = projects the user is directly assigned to, or that belong to one of their teams. Anything outside scope answers **404**.

## Commands

| Command | Purpose |
|---|---|
| `npm run lint` / `npm run typecheck` | static checks, both apps |
| `npm test` | unit tests (API + web) |
| `npm run test:e2e` | integration tests of the API on `DATABASE_URL_TEST` (database name must contain "test") |
| `npm run build` | production builds |
| `node scripts/gen-api-docs.mjs` | regenerate `docs/API_ENDPOINTS.md` from the running API |
| `npm run seed -w apps/api` | seed (builds first) |

## Repository layout

```
apps/api/    NestJS API (src/<module>/, prisma/schema.prisma + migrations, test/ = e2e)
apps/web/    Next.js app (src/app = pages and route handlers, src/components, src/lib)
deploy/aws/  scripts of the AWS deployment (EC2, load balancer, Auto Scaling, RDS)
docs/        audit, plan, checklist, API reference, architecture + UML (FR), report (FR), presentation (FR), testing, deployment
scripts/     dev-db.mjs (local PostgreSQL), gen-api-docs.mjs
docker-compose.yml, .github/workflows/, .env.example
```

## How it works in one paragraph

The browser talks only to Next.js. Login goes through `/api/auth/login`, which stores the JWT in an `httpOnly` cookie; every API call goes through `/api/proxy/*`, which adds the token and forwards to NestJS. NestJS validates the token (and checks in the database that it was not revoked), applies the role guard, then scopes every query to the projects the user may see. A single timer simulates a metric sample per server every 30 s, evaluates the alert rules (one alert per rule and server, closed automatically on recovery), and a CRITICAL alert opens or joins an incident.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| API exits with `Invalid environment: JWT_SECRET ...` | `JWT_SECRET` missing or shorter than 32 characters |
| `EADDRINUSE` on 3000 / 4000 / 5433 | another process uses the port; stop it or change `WEB_PORT` / `API_PORT` / `DEV_DB_PORT` |
| Login page says "The API is unreachable" | API not running, or `API_INTERNAL_URL` wrong (`http://localhost:4000` locally, `http://api:4000` in Docker) |
| `test:e2e` refuses to start | `DATABASE_URL_TEST` missing or not pointing at a database whose name contains "test" |
| Prisma cannot connect | is `npm run dev:db` still running? check `DATABASE_URL` host/port |
| Dashboard shows no data | wait for the first monitoring cycle (30 s) or re-run `npm run db:seed` |
| 429 on login | rate limit (10 attempts/min per IP and per email); wait a minute |
| First `npm install` is slow | OneDrive syncs `node_modules`; keep the project outside a synced folder if possible |

## Documentation

[Audit](docs/PROJECT_AUDIT.md) · [Plan](docs/IMPLEMENTATION_PLAN.md) · [Checklist and grading evidence](docs/IMPLEMENTATION_CHECKLIST.md) · [API endpoints](docs/API_ENDPOINTS.md) · [Architecture et UML (FR)](docs/ARCHITECTURE_ET_UML.md) · [Rapport technique (FR)](docs/RAPPORT_TECHNIQUE.md) · [Présentation (FR)](docs/PRESENTATION.md) · [Testing report](docs/TESTING_REPORT.md) · [Deployment](docs/DEPLOYMENT.md)

## How it was built

The application was developed from October to December 2026 in a second repository, `first-nest-js`. This repository began in November 2026 with NestJS and Next.js scaffolds (TypeORM); the history of `first-nest-js` was then joined to it, with its original dates. Claude (Anthropic) was used as a coding assistant: the commits it took part in carry its name, as author or as `Co-Authored-By`.

## Known limitations

Simulated metrics only; single API replica (in-memory rate limiter and monitoring timer); no WebSocket (UI polls every 15-30 s); the Compose stack has not been run end to end (CI builds both images and checks the file). With two servers on AWS, each API runs its own monitoring timer, so a sample is recorded twice.
