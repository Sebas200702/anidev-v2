/**
 * Test helper: the `@config/env` stub repository and service tests share.
 *
 * @module test-utils/silent-env-mock
 * @remarks
 * Usage: `vi.mock('@config/env', async () => (await import('@/test-utils/silent-env-mock')).silentEnvMock())`.
 */
export const silentEnvMock = () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
})

/** Like {@link silentEnvMock} plus a database URL so the SQL dialect can render. */
export const sqlEnvMock = () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
})
