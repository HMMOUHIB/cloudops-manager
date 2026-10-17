#!/bin/sh
set -e
echo "[api] applying database migrations..."
npx prisma migrate deploy
if [ "$RUN_SEED" = "true" ]; then
  echo "[api] seeding (idempotent: existing users and demo data are never overwritten)..."
  node dist/seed/seed.js
fi
exec node dist/main.js
