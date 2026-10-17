# API endpoints

_Generated from the OpenAPI document served at `/api/docs-json` by `node scripts/gen-api-docs.mjs` (68 operations, 13 groups). Do not edit by hand._

Interactive documentation: `http://localhost:4000/api/docs` (Swagger UI, use **Authorize** with the token returned by `POST /api/auth/login`).

- **Auth**: `Public` = no token; `JWT` = `Authorization: Bearer <token>`.
- **Roles**: roles allowed by the `@Roles` guard. "ADMIN, DEVOPS, VIEWER" means any authenticated user, but **resource-level scoping** still applies: ADMIN sees everything, DEVOPS and VIEWER only see projects they are assigned to or that belong to one of their teams (anything else answers 404).
- Errors: 401 missing/invalid token, 403 role not allowed, 404 not found or not visible, 409 conflict, 422 validation, 429 rate limit.
- List endpoints accept `page`, `limit` (max 100), `search`, `sortBy`, `order` plus resource-specific filters, and answer `{ items, meta: { page, limit, total, totalPages } }`.

## Auth

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| POST | `/api/auth/login` | Log in with email and password and receive a JWT | Public | - |
| POST | `/api/auth/register` | Self-register (always creates a VIEWER; can be disabled with ALLOW_REGISTRATION=false) | Public | - |
| GET | `/api/auth/me` | Protected profile of the authenticated user | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/auth/logout` | Log out: revokes every token issued so far for this account | JWT | ADMIN, DEVOPS, VIEWER |

## Users

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| PATCH | `/api/users/me` | Update my profile (display name only; the role cannot be changed here) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/users/me/password` | Change my password (revokes my existing tokens) | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/users/directory` | Minimal list of active users (id, name, role) for assignee pickers | JWT | ADMIN, DEVOPS |
| GET | `/api/users` | List users (ADMIN) with search, role / status filters and pagination | JWT | ADMIN |
| POST | `/api/users` | Create a user with a given role (ADMIN) | JWT | ADMIN |
| GET | `/api/users/{id}` | Get a user (ADMIN) | JWT | ADMIN |
| PATCH | `/api/users/{id}` | Update name / role / activation / password of a user (ADMIN, not on yourself) | JWT | ADMIN |
| DELETE | `/api/users/{id}` | Delete a user (ADMIN, never yourself or the last administrator) | JWT | ADMIN |

## Teams

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/teams` | List teams (ADMIN: all, others: teams they belong to) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/teams` | Create a team (ADMIN) | JWT | ADMIN |
| GET | `/api/teams/{id}` | Team details with its members | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/teams/{id}` | Update a team (ADMIN) | JWT | ADMIN |
| DELETE | `/api/teams/{id}` | Delete a team (ADMIN). Its projects are kept, unlinked from the team. | JWT | ADMIN |
| POST | `/api/teams/{id}/members` | Add a user to a team (ADMIN) | JWT | ADMIN |
| PATCH | `/api/teams/{id}/members/{userId}` | Change a member team role (ADMIN) | JWT | ADMIN |
| DELETE | `/api/teams/{id}/members/{userId}` | Remove a member from a team (ADMIN) | JWT | ADMIN |

## Projects

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/projects` | List the projects visible to me (assigned or through my teams) with filters | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/projects` | Create a project (ADMIN) | JWT | ADMIN |
| GET | `/api/projects/{id}` | Project details: environments and assigned users | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/projects/{id}` | Update a project (ADMIN) | JWT | ADMIN |
| DELETE | `/api/projects/{id}` | Delete a project and everything it contains (ADMIN) | JWT | ADMIN |
| POST | `/api/projects/{id}/assignments` | Assign a user directly to a project (ADMIN) | JWT | ADMIN |
| DELETE | `/api/projects/{id}/assignments/{userId}` | Remove a direct user assignment (ADMIN) | JWT | ADMIN |

## Environments

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/environments` | List environments of the projects visible to me | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/environments` | Create an environment in a project I can access (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| GET | `/api/environments/{id}` | Get an environment | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/environments/{id}` | Update an environment (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| DELETE | `/api/environments/{id}` | Delete an environment and its servers (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Servers

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/servers` | List servers (filters: project, environment, status, provider, region, search) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/servers` | Register a VPS / VM in an environment I can access (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| GET | `/api/servers/{id}` | Get a server with its latest metric sample | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/servers/{id}` | Update a server, including its status (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| DELETE | `/api/servers/{id}` | Delete a server with its applications and metrics (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Applications

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/applications` | List applications (filters: project, environment, server, status, search) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/applications` | Deploy / register an application on a server I can access (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| GET | `/api/applications/{id}` | Get an application | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/applications/{id}` | Update version / status / port (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| DELETE | `/api/applications/{id}` | Remove an application (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Monitoring

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/monitoring/info` | Describes the monitoring data source (simulated) and the sampling interval | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/monitoring/overview` | Latest sample and 24h availability of every visible server | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/monitoring/servers/{id}/latest` | Current (latest) metrics of a server and its 24h availability | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/monitoring/servers/{id}/metrics` | Metric history of a server, aggregated into time buckets (CPU, RAM, storage, availability) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/monitoring/servers/{id}/sample` | Take one simulated sample now and evaluate alert rules (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Alert rules

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/alert-rules` | List alert rules (configurable thresholds) of the projects visible to me | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/alert-rules` | Create an alert rule on a project or one of its servers (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| GET | `/api/alert-rules/{id}` | Get an alert rule | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/alert-rules/{id}` | Update threshold / severity / enabled flag of a rule (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| DELETE | `/api/alert-rules/{id}` | Delete an alert rule and its alerts (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Alerts

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/alerts` | Alert history with filters (status, severity, server, project, search) | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/alerts/{id}` | Get an alert | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/alerts/{id}/acknowledge` | Acknowledge an OPEN alert (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| POST | `/api/alerts/{id}/resolve` | Manually resolve an alert (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Incidents

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/incidents` | Incident history with filters (status, severity, project, server, assignee, search) | JWT | ADMIN, DEVOPS, VIEWER |
| POST | `/api/incidents` | Open an incident manually (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| GET | `/api/incidents/{id}` | Incident details with timeline and linked alerts | JWT | ADMIN, DEVOPS, VIEWER |
| PATCH | `/api/incidents/{id}` | Edit title / description / severity / assignee (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| POST | `/api/incidents/{id}/status` | Move the incident through its lifecycle OPEN > INVESTIGATING > RESOLVED > CLOSED (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |
| POST | `/api/incidents/{id}/comments` | Add a comment to the incident timeline (ADMIN, DEVOPS) | JWT | ADMIN, DEVOPS |

## Dashboard

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/dashboard/summary` | Counters: projects, servers by status, applications, active alerts, availability, averages | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/dashboard/trends` | CPU / memory / availability trend over the selected range (fleet average per bucket) | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/dashboard/fleet` | Per-server availability strips over the range (fleet heartbeat board) | JWT | ADMIN, DEVOPS, VIEWER |
| GET | `/api/dashboard/activity` | Recent operational activity feed | JWT | ADMIN, DEVOPS, VIEWER |

## Health

| Method | Path | Purpose | Auth | Allowed roles |
|---|---|---|---|---|
| GET | `/api/health` | Liveness probe (process is up) | Public | - |
| GET | `/api/health/ready` | Readiness probe (database reachable) | Public | - |
