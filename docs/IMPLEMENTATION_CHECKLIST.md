# Implementation checklist and grading evidence

Legend: **Done** = implemented and verified (evidence given). **Partial** / **Open** = see the reason. Nothing below is marked done without a check that was actually run.

## A. Analysis, UML, architecture (2 pts)

| Requirement | Status | Evidence |
|---|---|---|
| Requirements and architecture | Done | `ARCHITECTURE_ET_UML.md` sections 1-2, `PROJECT_AUDIT.md` |
| UML (use cases, classes, sequences), ER diagram | Done | Mermaid diagrams in `ARCHITECTURE_ET_UML.md`; ER checked against `apps/api/prisma/schema.prisma` (14 models) |
| Justified design decisions | Done | `ARCHITECTURE_ET_UML.md` section 7, `IMPLEMENTATION_PLAN.md` |

## B. NestJS backend (4 pts)

| Requirement | Status | Evidence |
|---|---|---|
| >= 8 related entities | Done | 14 models (User, Team, TeamMembership, Project, ProjectAssignment, Environment, Server, Application, Metric, AlertRule, Alert, Incident, IncidentEvent, ActivityLog) + migration `20261017184813_init` |
| >= 20 documented REST endpoints | Done | **68 operations** in Swagger (`/api/docs`), listed in `API_ENDPOINTS.md` (generated from the live OpenAPI document); e2e test asserts >= 20 |
| DTO validation, centralised errors | Done | Global `ValidationPipe` (whitelist + forbidNonWhitelisted, 422), `AllExceptionsFilter`; e2e tests send invalid/unknown fields |
| Pagination, search, filters, sorting | Done | `PageQueryDto` + whitelisted `orderBy`; e2e `business.e2e-spec.ts` ("paginates, searches, filters and sorts") |
| Prisma migrations + reproducible seed | Done | `prisma migrate deploy` applied on 3 empty databases (dev, test, prod simulation); `npm run seed` idempotent |

## C. Next.js frontend (3 pts)

| Requirement | Status | Evidence |
|---|---|---|
| All required pages | Done | 18 pages plus the not-found page and an access-denied view (`next build` lists the routes); inspected in a real browser (screenshots taken during Phase 9) |
| Real API integration, centralised client | Done | `src/lib/api.ts`, proxy route handler; no hard-coded business data |
| Loading / error / empty / success states | Done | Skeletons, `ErrorState`, `EmptyState`, toasts; covered by `crud-page.test.tsx` (500, 403, empty, loading, 422) |
| Responsive, accessible | Done (reviewed manually) | Checked at 1280 px and 390 px; dialog focus handled natively, visible focus ring, labels on every control, reduced-motion respected. No automated a11y audit was run. |
| Role-aware navigation | Done | `shell.test.tsx`; viewer session inspected in the browser |

## D. Authentication and security (2 pts)

| Requirement | Status | Evidence |
|---|---|---|
| JWT login, protected profile, expiry | Done | `auth.e2e-spec.ts` |
| Three roles with distinct permissions | Done | RBAC matrix test: 16 actions x 3 roles (`rbac.e2e-spec.ts`) |
| Resource ownership (no IDOR) | Done | Cross-tenant GET/PATCH/DELETE/POST all answer 404 (`rbac.e2e-spec.ts`) |
| Password hashing, revocation, no secrets in responses | Done | bcrypt; `tokenVersion` bump on logout / password / role change; responses never contain `passwordHash` |
| Rate limiting of login | Done | Unit tests + live check: 10 failures -> 401, then 429 with `Retry-After` |
| CORS, security headers, CSRF | Done | Live checks: foreign origin gets no `Access-Control-Allow-Origin`; helmet headers; proxy refuses cross-origin POST (403); cookie `HttpOnly; SameSite=Lax` |
| Dependency audit | Done | `npm audit --omit=dev`: 0 vulnerabilities (dev tooling reports moderate issues, not shipped) |

## E. Business features and monitoring (3 pts)

| Requirement | Status | Evidence |
|---|---|---|
| Projects, teams, environments, servers, applications | Done | e2e CRUD tests + UI |
| Persisted metric history, charts from API | Done | `Metric` table, `/monitoring/servers/:id/metrics`; charts in browser |
| Configurable alert rules, no duplicate alerts | Done | e2e: 3 samples over a threshold -> 1 alert; recovery -> auto-resolved |
| Incident lifecycle and history | Done | e2e: valid and invalid transitions (409), timeline |
| Dashboard figures equal DB data | Done | e2e dashboard test compares figures to seeded fixtures, incl. empty-data case |
| Real metrics from servers | Not implemented (allowed) | Simulation is explicit; `MetricsProvider` is the extension point |

## F. Docker and cloud deployment (3 pts)

| Requirement | Status | Evidence / reason |
|---|---|---|
| Dockerfiles (api, web), Compose, persistent volume, health checks, env vars | Written | `apps/*/Dockerfile`, `docker-compose.yml` |
| **Images and Compose stack verified** | **Open** | Docker is not installed on the development machine. Partial verification: a production-only install (`npm ci --omit=dev`) in a clean folder ran the real entrypoint (migrate -> seed -> serve) successfully; `next build` standalone output compiles. **Next action:** run `docker compose up -d --build` on a machine with Docker and tick this line (CI also builds both images). |
| PostgreSQL persistence verified | Partial | Data survived API restarts on the dev database; the Compose named volume itself is unverified (same blocker) |
| Deployed on a VPS / cloud | **Open** | No deployment was performed. `DEPLOYMENT.md` documents the procedure; `deploy.yml` is written but never run. |

## G. Tests and code quality (1 pt)

| Requirement | Status | Evidence |
|---|---|---|
| Jest unit tests | Done | API 43, web 41 (`TESTING_REPORT.md`) |
| Integration / e2e on an isolated DB | Done | 53 e2e tests on `cloudops_test`; refuses to run if the DB name lacks "test" |
| Lint, type-check, builds | Done | `npm run lint`, `typecheck`, `build` all pass |
| Coverage | Partial | Unit coverage of the API is 21.5% of statements because services are exercised by the e2e suite, which is not instrumented. No coverage figure is claimed for e2e. |

## H. Documentation and presentation (2 pts)

| Requirement | Status | Evidence |
|---|---|---|
| README, Swagger, architecture, UML | Done | `README.md`, `/api/docs`, `ARCHITECTURE_ET_UML.md` |
| French technical report (10-15 pages) | Done (source) | `RAPPORT_TECHNIQUE.md` (about 5 100 words). Not exported to PDF: no converter is configured here; export with the command in `DEPLOYMENT.md`/README (pandoc) or print from an editor. |
| Presentation outline, demo plan, Q&A prep | Done | `PRESENTATION.md` |
| Screenshots | Not included | The report refers to the live application; no screenshot files are committed. Take them from the running app before submission. |

## Bonus

| Item | Status |
|---|---|
| CI with GitHub Actions | Written (`ci.yml`), **never executed** (no GitHub run was possible from here) |
| Deployment workflow | Written (`deploy.yml`, manual, uses GitHub Secrets), never executed |
| WebSocket live updates | Not implemented: the UI polls every 15-30 s (documented fallback) |
| Real metrics / AWS-Azure deployment | Not implemented |

## Final acceptance gate

| Item | State |
|---|---|
| Frontend starts, production build OK | Yes |
| Backend starts, production build OK | Yes |
| Migrations work on an empty database | Yes |
| Seed loads safely and is re-runnable | Yes |
| Login + protected profile | Yes |
| Three roles enforced | Yes |
| >= 8 related entities / >= 20 endpoints | Yes (14 / 68) |
| Swagger accurate | Yes (generated from code; one doc, no hand-written endpoint list) |
| Pagination, search, filters | Yes |
| Monitoring history persisted, charts use API | Yes |
| Alert rules -> alerts, incident management | Yes |
| Dashboard calculations accurate | Yes (e2e) |
| Unauthorized requests rejected | Yes |
| Docker Compose builds and starts | **No evidence yet** (no Docker available) |
| PostgreSQL persistence in Compose | **No evidence yet** |
| No secrets committed | Yes (`.env` ignored; `git grep` found only test fixtures) |
| README reproducible | Yes for the local (no Docker) path, which was executed; Docker path unverified |
| Demo can be completed reliably | Yes locally; rehearse on the target machine |
