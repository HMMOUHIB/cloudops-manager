// Runs once before the e2e suite: applies the Prisma migrations to the ISOLATED test database.
import { execSync } from 'node:child_process';

export default async function globalSetup() {
  for (const file of ['.env', '../../.env']) {
    try {
      process.loadEnvFile(file);
    } catch {
      // no env file: rely on the real environment (CI)
    }
  }
  const url = process.env.DATABASE_URL_TEST;
  if (!url || !/test/i.test(new URL(url).pathname)) {
    throw new Error('DATABASE_URL_TEST must be set and point to a database whose name contains "test" (its tables are wiped)');
  }
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}
