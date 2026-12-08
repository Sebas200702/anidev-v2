/**
 * Shared mock environment values for Vitest route and schema tests.
 *
 * @module shared/__tests__/helpers/test-env
 */
export const TEST_ENV = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  REDIS_URL: 'redis://localhost:6379',
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
  LOG_LEVEL: 'silent',
} as const
