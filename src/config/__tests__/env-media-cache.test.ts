/**
 * Env tests for the optional `/media` disk cache variables.
 *
 * @module config/__tests__/env-media-cache
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const baseEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
  REDIS_URL: 'redis://localhost:6379',
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
}

const loadEnv = async (overrides: Record<string, unknown> = {}) => {
  vi.resetModules()
  for (const [key, value] of Object.entries({ ...baseEnv, ...overrides })) {
    vi.stubEnv(key, value === undefined ? '' : String(value))
  }
  return import('@config/env')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('env MEDIA_CACHE_DIR / MEDIA_CACHE_BUDGET_MB', () => {
  it('are undefined when unset or empty', async () => {
    const { env } = await loadEnv({
      MEDIA_CACHE_DIR: '',
      MEDIA_CACHE_BUDGET_MB: '',
    })
    expect(env.MEDIA_CACHE_DIR).toBeUndefined()
    expect(env.MEDIA_CACHE_BUDGET_MB).toBeUndefined()
  })

  it('accept an absolute dir and a positive integer budget', async () => {
    const { env } = await loadEnv({
      MEDIA_CACHE_DIR: '/data/media-cache',
      MEDIA_CACHE_BUDGET_MB: '2048',
    })
    expect(env.MEDIA_CACHE_DIR).toBe('/data/media-cache')
    expect(env.MEDIA_CACHE_BUDGET_MB).toBe(2048)
  })

  it('rejects a relative dir and a non-positive budget', async () => {
    await expect(loadEnv({ MEDIA_CACHE_DIR: 'cache' })).rejects.toThrow()
    await expect(loadEnv({ MEDIA_CACHE_BUDGET_MB: '0' })).rejects.toThrow()
  })
})
