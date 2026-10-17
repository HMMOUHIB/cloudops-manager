// Unit tests (no database needed). Run with: npm test
export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  // our sources import with a .js extension (NodeNext); map back to the .ts file
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: { '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/../tsconfig.json' }] },
  extensionsToTreatAsEsm: ['.ts'],
  collectCoverageFrom: ['**/*.ts', '!generated/**', '!main.ts', '!seed/**', '!**/*.module.ts', '!**/*.dto.ts'],
  coverageDirectory: '../coverage',
};
