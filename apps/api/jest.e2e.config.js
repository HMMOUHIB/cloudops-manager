// Integration / e2e tests against the isolated DATABASE_URL_TEST database. Run with: npm run test:e2e
export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  rootDir: 'test',
  testRegex: '.*\\.e2e-spec\\.ts$',
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: { '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/../tsconfig.json' }] },
  extensionsToTreatAsEsm: ['.ts'],
  globalSetup: '<rootDir>/global-setup.js',
  setupFiles: ['<rootDir>/setup-env.ts'],
  testTimeout: 30000,
};
