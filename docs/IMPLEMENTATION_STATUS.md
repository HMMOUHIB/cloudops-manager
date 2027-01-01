# Implementation status (resume file)

_Last updated after Phase 10. All phases are done except the items listed under "Open"._

## Completed
- Phase 0: audit (`PROJECT_AUDIT.md`). Scaffold moved to `apps/api`; original starter files parked in `.scaffold-backup/` (git-ignored, safe to delete).
- Phases 1-3: Prisma schema (14 models) + migration `init`, 13 NestJS modules, JWT + guards + RBAC + project scoping, Swagger (68 operations), seed, simulated monitoring engine with alert hysteresis.
- Phases 4-7: Next.js app (18 pages + 404 + access denied) with same-origin proxy and `httpOnly` cookie, charts, fleet availability strips, light/dark themes.
- Phase 8: Dockerfiles, `docker-compose.yml`, GitHub Actions (`ci.yml`, `deploy.yml`).
- Phase 9: lint, type-check, all tests, builds, browser inspection (admin + viewer, desktop + mobile, light + dark), live security checks.
- Phase 10: README, API reference (generated), architecture + UML (8 Mermaid diagrams validated by rendering), French report (~5 100 words), French presentation, testing report, deployment guide, checklist.

## Verified results
- `npm run lint`, `npm run typecheck`: clean.
- API unit 44, API e2e 53 (isolated DB), web 66: all pass (30 Dec 2026). `npm run build`: OK. `npm audit`: 0, dev tools included.

## Open (needs a machine/account this environment did not have)
1. **Docker Compose**: run `docker compose up -d --build`, check 3 healthy services and that data survives `down` / `up`. The two images already ran on AWS.
2. **Deployment**: done on Vercel, Render and Aiven (online) and on AWS (tested 1 January 2027, then removed).
3. **Report PDF** and **screenshots** for the written report: export with pandoc (command in `DEPLOYMENT.md`) and capture from the running app.
4. Optional bonus: WebSocket live updates (UI polls every 15-30 s).

## Environment facts
- Local PostgreSQL = `npm run dev:db` (embedded-postgres, port 5433, data in `.pgdata`). `.env` at repo root (git-ignored) is configured for it.
- Nest 12 is ESM-only; Jest runs in ESM mode. `@nestjs/throttler` (CJS) was replaced by an in-house rate-limit guard.
- Shell note: heredocs containing backticks or backslashes get corrupted by the tool wrapper; use the Write tool for source files.
