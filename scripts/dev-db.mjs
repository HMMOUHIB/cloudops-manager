// Docker-less local PostgreSQL for development and e2e tests (uses the `embedded-postgres` npm package).
// Production / demo use Docker Compose instead. Data persists in ./.pgdata between runs.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const port = Number(process.env.DEV_DB_PORT ?? 5433);
const databaseDir = resolve(process.cwd(), '.pgdata');
const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) await pg.initialise();
await pg.start();
for (const name of ['cloudops', 'cloudops_test']) {
  try {
    await pg.createDatabase(name);
  } catch {
    // already exists
  }
}
console.log(`Dev PostgreSQL ready on postgresql://postgres:postgres@localhost:${port}/cloudops (Ctrl+C to stop)`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
