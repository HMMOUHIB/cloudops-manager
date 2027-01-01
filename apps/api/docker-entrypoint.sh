#!/bin/sh
set -e
echo "[api] applying database migrations..."
if [ -n "$DB_SSL_CA" ]; then
  # hosted PostgreSQL (Aiven): give the migration engine the provider's CA so TLS is verified
  printf '%s\n' "$DB_SSL_CA" > /tmp/db-ca.pem
  case "$DATABASE_URL" in *\?*) sep='&' ;; *) sep='?' ;; esac
  DATABASE_URL="${DATABASE_URL}${sep}sslcert=/tmp/db-ca.pem" npx prisma migrate deploy
else
  npx prisma migrate deploy
fi
if [ "$RUN_SEED" = "true" ]; then
  echo "[api] seeding (idempotent: existing users and demo data are never overwritten)..."
  node dist/seed/seed.js
fi
exec node dist/main.js
