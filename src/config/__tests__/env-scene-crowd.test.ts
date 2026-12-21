/**
 * Env tests for the crowd scene contribution flags (S29).
 *
 * @module config/__tests__/env-scene-crowd
 * @remarks
 * Regression: the keys must be in the explicit `process.env` mapping passed to
 * the schema, otherwise they are always `undefined` at runtime.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const baseEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
  REDIS_URL: 'redis://localhost:6379',
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
}

const loadEnv = async (overrides: Record<string, string> = {}) => {
  vi.resetModules()
  for (const [key, value] of Object.entries({ ...baseEnv, ...overrides })) {
    vi.stubEnv(key, value)
  }
  return import('@config/env')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('env SCENE_CROWD_ENABLED / SCENE_CROWD_SECRET', () => {
  it('reads both variables from process.env', async () => {
    const { env } = await loadEnv({
      SCENE_CROWD_ENABLED: 'true',
      SCENE_CROWD_SECRET: 's'.repeat(32),
    })
    expect(env.SCENE_CROWD_ENABLED).toBe(true)
    expect(env.SCENE_CROWD_SECRET).toBe('s'.repeat(32))
  })

  it('defaults to off with no secret', async () => {
    const { env } = await loadEnv({
      SCENE_CROWD_ENABLED: '',
      SCENE_CROWD_SECRET: '',
    })
    expect(env.SCENE_CROWD_ENABLED).toBe(false)
    expect(env.SCENE_CROWD_SECRET).toBeUndefined()
  })

  it('rejects a secret shorter than 32 characters', async () => {
    await expect(
      loadEnv({ SCENE_CROWD_ENABLED: 'true', SCENE_CROWD_SECRET: 'short' })
    ).rejects.toThrow()
  })
})
