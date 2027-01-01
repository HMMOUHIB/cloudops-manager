# Deployment guide

> **Status (1 January 2027)**: online on Vercel + Render + Aiven (section 3.1). Deployed and tested on AWS, then removed (section 3.2). The Compose stack (section 2) has not been run end to end yet.

## 1. Local, without Docker (verified path)

```bash
npm install
cp .env.example .env            # then edit: see the "local" values in the comments
npm run dev:db                  # real PostgreSQL 17 on :5433 (keep this terminal open)
npm run db:migrate              # prisma migrate deploy
npm run db:seed                 # administrator + demo data (idempotent)
npm run dev:api                 # http://localhost:4000  (Swagger: /api/docs)
npm run dev:web                 # http://localhost:3000
```

For the local run use `DATABASE_URL=postgresql://postgres:postgres@localhost:5433/cloudops` and `DATABASE_URL_TEST=postgresql://postgres:postgres@localhost:5433/cloudops_test`.

## 2. Docker Compose (VPS, VM or local)

Requirements: Docker Engine with the Compose plugin, a machine with 2 GB RAM or more.

```bash
git clone <repo-url> cloudops && cd cloudops
cp .env.example .env
# edit .env: replace every CHANGE_ME (database password, JWT secret, admin password).
#   - use letters and digits only in POSTGRES_PASSWORD (it is embedded in a URL)
#   - JWT_SECRET: openssl rand -base64 48
#   - set SEED_DEMO_DATA=true and DEMO_PASSWORD=... only for a demonstration
docker compose up -d --build
docker compose ps               # db, api, web should become "healthy"
docker compose logs -f api      # shows: migrations applied, seed, "API listening"
```

What happens at start: `db` becomes healthy -> `api` runs `prisma migrate deploy`, then (because `RUN_SEED=true`) the idempotent seed, then serves -> `web` starts once the API is healthy.

Open `http://<host>:3000` (application) and `http://<host>:4000/api/docs` (Swagger).

**Verify (what to check and show)**
1. `docker compose ps` shows three healthy services.
2. Log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Create a project, then `docker compose down` and `docker compose up -d`: the project is still there (named volume `pgdata`).
4. `docker compose run --rm api npx prisma migrate status` reports the schema up to date.

**Stop without losing data**: `docker compose down` (never add `-v`, which deletes the volume).

**Update**: `git pull && docker compose up -d --build` (new migrations are applied automatically at start).

**Backup**: `docker compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup.sql`

### Why the browser and the containers use different addresses

The browser only talks to the **web** container (`:3000`). The Next.js route handlers forward `/api/proxy/*` to the API using `API_INTERNAL_URL=http://api:4000`, a hostname that exists only inside the Compose network. The browser never needs to know the API address and no CORS configuration is involved for the application itself (`CORS_ORIGINS` only matters for direct calls such as Swagger from another origin).

### Production hardening checklist

- Put a reverse proxy (Caddy, Traefik or nginx) in front with HTTPS, then set `COOKIE_SECURE=true`.
- Do not publish port 4000 publicly if you do not need Swagger (remove the `ports` entry of `api` or firewall it). If the API stays reachable, note that `TRUST_PROXY=1` lets a direct caller forge `X-Forwarded-For`; the per-email login limit still applies.
- `ALLOW_REGISTRATION=false` (default in Compose) once the administrator exists.
- Run **one** API replica (rate-limit counters and the monitoring engine live in the process).
- Change the seeded demo passwords or leave `SEED_DEMO_DATA=false`.

## 3. Cloud

### 3.1 Online now: Vercel, Render, Aiven

| Part | Host | Notes |
|---|---|---|
| Web | Vercel | `API_INTERNAL_URL` points to the Render API |
| API | Render (`render.yaml`, Docker) | sleeps when idle; `/api/wake` of the web app wakes it |
| PostgreSQL | Aiven | TLS verified with the CA certificate (`DB_SSL_CA`) |

### 3.2 AWS

Scripts and results: [`deploy/aws/README.md`](../deploy/aws/README.md).

### 3.3 VPS outline

1. Create a VM (Ubuntu LTS), open ports 22, 80, 443 only.
2. Install Docker (`curl -fsSL https://get.docker.com | sh`), clone the repository, create `.env`, run section 2.
3. Add a reverse proxy with automatic HTTPS (for example Caddy: `cloudops.example.com { reverse_proxy localhost:3000 }`).
4. Optional automation: `.github/workflows/deploy.yml` (manual trigger) connects over SSH with the GitHub Secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PATH` and runs `git pull && docker compose up -d --build`. It has never been executed.

## 4. CI

`.github/workflows/ci.yml` runs on every push/PR: install, lint, type-check, unit tests, e2e tests against a PostgreSQL service container, production builds, then builds both Docker images and validates `docker compose config`.

## 5. Exporting the French report to PDF

```bash
pandoc docs/RAPPORT_TECHNIQUE.md -o RAPPORT_TECHNIQUE.pdf --toc --pdf-engine=xelatex -V mainfont="DejaVu Sans"
```

(Mermaid diagrams render on GitHub; for the PDF, export them with `npx @mermaid-js/mermaid-cli -i docs/ARCHITECTURE_ET_UML.md -o docs/diagrams.md` or screenshot them.)
