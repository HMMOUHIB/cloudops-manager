# Implementation plan

Mapped to the 8-week roadmap of the specification. The project was done by one student; because the whole work was carried out in a compressed period, the weeks below describe the **order and verification criteria**, not calendar dates.

| Week / phase | Scope | Depends on | Verification criterion | Status |
|---|---|---|---|---|
| 1 - Audit, analysis | Repository audit, requirements, architecture, UML, permission model | - | `PROJECT_AUDIT.md`, `ARCHITECTURE_ET_UML.md` | Done |
| 2 - Data | Prisma schema (14 models), migration, seed, NestJS modules | 1 | `prisma migrate deploy` on an empty DB; `npm run seed`; ER diagram matches schema | Done |
| 3 - Security | JWT, guards, roles, DTO validation, Swagger, backend tests | 2 | 53 e2e tests incl. RBAC matrix and IDOR; Swagger lists >= 20 endpoints | Done |
| 4 - Frontend base | Next.js, login, role-aware navigation, API client | 3 | Login works in a real browser; 401 redirects; viewer cannot see admin pages | Done |
| 5 - CRUD | Projects, teams, environments, servers, applications, filters | 4 | Create/edit/delete/search/sort/paginate on each resource from the UI | Done |
| 6 - Monitoring | Simulated engine, charts, alert rules, incidents, dashboard | 5 | Breach opens exactly one alert; recovery resolves it; CRITICAL opens an incident; dashboard figures equal DB counts | Done |
| 7 - Delivery | Dockerfiles, Compose, CI, deployment notes | 6 | Prod-only install migrates, seeds and serves (verified without Docker); **Compose build not verified (no Docker here)** | Partly verified |
| 8 - Finish | Regression, security pass, documentation, report, defence material | 7 | `TESTING_REPORT.md`, French report and presentation | Done (see checklist for open items) |

## Technical decisions (short)

- Backend is the only security boundary; UI hides controls only as a convenience.
- Visibility is derived from one chain `Team/Assignment -> Project -> Environment -> Server -> Application/Metric/Alert`, implemented once in `AccessService` and applied to every query, so unauthorised resources answer **404** (no existence leak).
- Monitoring data is **simulated and labelled as such** everywhere; the metrics source is a replaceable provider.
- Browser never calls the API directly: Next.js route handlers proxy it with the cookie, which avoids CORS, keeps the token away from page scripts, and removes the Docker "internal vs public hostname" problem.
