import { defineConfig } from 'prisma/config';

// Prisma 7 does not read .env by itself: load the local or repo-root .env if present.
for (const file of ['.env', '../../.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file missing: rely on the real environment
  }
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // placeholder only lets `prisma generate` run without a database
  datasource: { url: process.env.DATABASE_URL ?? 'postgresql://invalid' },
});
