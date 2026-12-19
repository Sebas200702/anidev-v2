/**
 * Tests for `PUBLIC_SENTRY_DSN` in {@link module:config/env}.
 *
 * @module config/__tests__/env-public-sentry
 * @remarks
 * The value is baked at build time (`import.meta.env`), so it is read in
 * `env.ts` only and the CSP builder consumes it from `env`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const baseEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
  REDIS_URL: 'redis://localhost:6379',
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
}

const loadEnv = async (publicDsn: string) => {
  vi.resetModules()
  for (const [key, value] of Object.entries(baseEnv)) vi.stubEnv(key, value)
  vi.stubEnv('PUBLIC_SENTRY_DSN', publicDsn)
  return import('@config/env')
}

afterEach(() => vi.unstubAllEnvs())

describe('env PUBLIC_SENTRY_DSN', () => {
  it('exposes the build-time DSN', async () => {
    const { env } = await loadEnv('http://key@localhost:8080/1')
    expect(env.PUBLIC_SENTRY_DSN).toBe('http://key@localhost:8080/1')
  })

  it('treats an empty value as unset', async () => {
    const { env } = await loadEnv('')
    expect(env.PUBLIC_SENTRY_DSN).toBeUndefined()
  })
})
