'use strict';

// Pruebas del backend. Las del frontend las corre Vitest dentro de frontend/.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/backend/tests'],
  testMatch: ['**/*.test.js'],
  setupFiles: ['<rootDir>/backend/tests/helpers/entorno.js'],
  // MongoDB en memoria puede tardar en arrancar la primera vez (descarga el binario)
  testTimeout: 60000,
  restoreMocks: true,
  collectCoverageFrom: ['backend/src/**/*.js', 'api/**/*.js', '!backend/src/server.js'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { statements: 90, branches: 80, functions: 90, lines: 90 },
  },
};
