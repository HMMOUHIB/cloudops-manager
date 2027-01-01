// Loaded in every e2e test file before the app: points the API at the isolated test database.
for (const file of ['.env', '../../.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    // no env file: rely on the real environment (CI)
  }
}
const testUrl = process.env.DATABASE_URL_TEST;
if (!testUrl || !/test/i.test(new URL(testUrl).pathname)) {
  throw new Error('Refusing to run e2e tests: DATABASE_URL_TEST must point to a database whose name contains "test"');
}
process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'e2e-test-secret-e2e-test-secret-0123456789';
process.env.BCRYPT_ROUNDS = '4';
process.env.AUTH_RATE_LIMIT = '1000';
process.env.RATE_LIMIT = '100000';
process.env.MONITORING_INTERVAL_SECONDS = '0';
process.env.ALLOW_REGISTRATION = 'true';
