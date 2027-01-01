# Testing report

Figures of 1 January 2027 (Node 22, real PostgreSQL). The manual checks at the end date from 17 October 2026, on the development machine (Windows 11, PostgreSQL 17 via `embedded-postgres`).

## Results

| Command | What it runs | Result |
|---|---|---|
| `npm run lint` | oxlint on API and web sources | 0 findings |
| `npm run typecheck` | `tsc --noEmit` on both apps | 0 errors |
| `npm test -w apps/api` | 7 unit suites (Jest, ESM mode) | **44 passed, 0 failed** |
| `npm run test:e2e -w apps/api` | 4 integration suites against the isolated database `cloudops_test` | **53 passed, 0 failed** |
| `npm test -w apps/web` | 8 suites (Jest + React Testing Library, jsdom) | **66 passed, 0 failed** |
| `npm run build` | `nest build` + `next build` | both succeed |
| `npm audit --omit=dev` | known vulnerabilities in shipped dependencies | 0 |

Total: **163 automated tests, all passing**. Unit coverage of the API (statements) is 21.5%: the services and controllers are verified by the e2e suite, which is not instrumented, so no overall coverage percentage is claimed.

## Safety of the e2e suite

`test/setup-env.ts` and `test/global-setup.js` read `DATABASE_URL_TEST` and **refuse to run** unless the database name contains "test"; tables of that database are truncated between suites. The development database `cloudops` is never touched by tests.

## What is covered

**API unit tests** - simulator determinism and per-scenario ranges; alert threshold logic (GT/LT, availability, unreachable servers, hysteresis against flapping, derived server status); incident lifecycle transitions; pagination helpers and sort whitelist (SQL-injection-shaped `sortBy` falls back); access filters per role; `RolesGuard` allowed/forbidden; exception mapping (no internals leaked on 500); rate-limit guard (limit, per-IP, per-email, skip); auth service (success, identical error for wrong password/unknown email/inactive account, VIEWER-only registration, hash never equals password, logout revokes); users rules (no self role change, no self delete, last administrator protected, token revocation on role change).

**API e2e tests (real PostgreSQL)**
- *Authentication*: login, 401s, DTO validation (422) and unknown fields, `/auth/me`, public vs protected routes, registration, profile cannot change role, logout and password change revoke tokens, deactivated users cut off immediately, admin user management rules.
- *RBAC*: 16 actions x 3 roles matrix; cross-tenant access (GET, PATCH, DELETE, POST) always 404; direct project assignment grants then revokes access; malformed ids rejected with 400.
- *Business*: project CRUD and validation, pagination/search/filter/sort, teams and memberships, server/application/environment CRUD with 409/422 cases, full incident lifecycle including invalid transitions, Swagger availability (>= 20 operations, bearer scheme).
- *Monitoring*: sample persistence, a breach opens exactly one alert across repeated samples, acknowledge/resolve rules, automatic resolution on recovery, OFFLINE server with CRITICAL alert and a single linked incident, disabled rule closes alerts, history/latest/availability, MAINTENANCE servers not sampled, dashboard figures vs fixtures, tenant scoping of the dashboard, empty-data behaviour.

**Web tests** - API client (query building, status -> message mapping, error and 204 handling, network failure); login form (validation, 401/422/429/502/network messages, redirect, open-redirect protection); `CrudPage` (server-side paginated request, loading skeleton, read-only role has no create/edit/delete controls, writer has them, empty state, 500 and 403 states, local required-field validation, mapping of a backend 422 onto the field, successful create + reload + toast); role-aware navigation (admin-only link hidden for DEVOPS/VIEWER, honest "Simulated metrics" label).

## Manual checks performed against the running system

- Browser session as ADMIN and as VIEWER (desktop 1280 px and mobile 390 px): dashboard, servers, monitoring, server detail with charts, incident detail, access-denied page. One defect found and fixed (clipped Y-axis labels).
- Login rate limit: 10 wrong attempts -> 401, the following ones -> 429 with `Retry-After`.
- Cookie flags (`HttpOnly; SameSite=Lax`), CORS (foreign origin gets no `Access-Control-Allow-Origin`), security headers, cross-origin POST through the proxy refused (403), no-token proxy call 401.
- Production-only dependency install (`npm ci --omit=dev`) started the compiled API through the real entrypoint (migrate, seed, serve) against a fresh database.

## Not run / limitations

- `docker compose up`: not run end to end. Both images are built by the CI workflow, and ran on AWS on 1 January 2027.
- No automated accessibility or end-to-end browser test suite (Playwright was used interactively only).
- No load test. The in-memory rate limiter and the single monitoring engine assume **one API replica** (documented limitation).
