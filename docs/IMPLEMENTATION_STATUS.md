# Implementation status (resume file)

_Last updated: backend complete and tested; frontend not started._

## Completed
- Phase 0: repo audit (see `PROJECT_AUDIT.md`). Scaffold moved to `apps/api`, original starter files parked in `.scaffold-backup/` (git-ignored, safe to delete).
- Phase 1-3: Prisma schema (14 models) + migration `init`, NestJS modules (auth, users, teams, projects, environments, servers, applications, monitoring, alert-rules, alerts, incidents, dashboard, health), JWT + guards + RBAC + resource scoping, Swagger at `/api/docs`, seed script, simulated monitoring engine.
- Tests: 43 unit tests (`npm test`) and 53 e2e tests (`npm run test:e2e`, isolated DB `cloudops_test`) pass.

## Environment facts
- Docker is NOT installed on the dev machine: Compose files cannot be built/verified locally.
- Local PostgreSQL = `npm run dev:db` (embedded-postgres on port 5433, data in `.pgdata`). `.env` at repo root (git-ignored) is configured for it.
- Nest 12 is ESM-only; Jest runs in ESM mode (`--experimental-vm-modules`). `@nestjs/throttler` (CJS) was replaced by an in-house rate-limit guard for this reason.
- Shell note: heredocs containing backticks or backslashes get corrupted by the tool wrapper; use the Write tool for source files.

## Remaining (in order)
1. Phase 4-7: Next.js frontend in `apps/web` (proxy route handlers with httpOnly cookie, SWR, Tailwind, recharts).
2. Phase 8: Dockerfiles, docker-compose.yml, GitHub Actions CI.
3. Phase 9: lint, build, browser inspection, security pass.
4. Phase 10: docs (API_ENDPOINTS, checklist, plan, UML/ERD diagrams, French report, French presentation, README).

## Next action
Scaffold `apps/web` (Next.js App Router, TypeScript).
