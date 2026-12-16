/**
 * Env tests for the scene-layer flags of the image search (S21).
 *
 * @module config/__tests__/env-image-search-scene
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

describe('env IMAGE_SEARCH_SCENE_ENABLED / IMAGE_SEARCH_TRACE_MOE_ENABLED', () => {
  it('default to scene off and trace.moe on (production unchanged)', async () => {
    const { env } = await loadEnv({
      IMAGE_SEARCH_SCENE_ENABLED: '',
      IMAGE_SEARCH_TRACE_MOE_ENABLED: '',
    })
    expect(env.IMAGE_SEARCH_SCENE_ENABLED).toBe(false)
    expect(env.IMAGE_SEARCH_TRACE_MOE_ENABLED).toBe(true)
  })

  it('accept scene on with trace.moe off', async () => {
    const { env } = await loadEnv({
      IMAGE_SEARCH_SCENE_ENABLED: 'true',
      IMAGE_SEARCH_TRACE_MOE_ENABLED: 'false',
    })
    expect(env.IMAGE_SEARCH_SCENE_ENABLED).toBe(true)
    expect(env.IMAGE_SEARCH_TRACE_MOE_ENABLED).toBe(false)
  })
})
