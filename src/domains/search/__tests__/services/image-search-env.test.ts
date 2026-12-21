/**
 * Env defaults for the image search variables (S12).
 *
 * @module domains/search/__tests__/services/image-search-env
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

describe('image search env (S12)', () => {
  it('defaults: flash-lite model, AnimeTrace off, 5000 ms budget', async () => {
    const { env } = await loadEnv({
      IMAGE_SEARCH_LLM_MODEL: '',
      IMAGE_SEARCH_ANIMETRACE_ENABLED: '',
      IMAGE_SEARCH_BUDGET_MS: '',
    })
    expect(env.IMAGE_SEARCH_LLM_MODEL).toBe('gemini-3.5-flash-lite')
    expect(env.IMAGE_SEARCH_ANIMETRACE_ENABLED).toBe(false)
    expect(env.IMAGE_SEARCH_BUDGET_MS).toBe(5_000)
  })

  it('accepts overrides', async () => {
    const { env } = await loadEnv({
      IMAGE_SEARCH_ANIMETRACE_ENABLED: 'TRUE',
      IMAGE_SEARCH_BUDGET_MS: '8000',
    })
    expect(env.IMAGE_SEARCH_ANIMETRACE_ENABLED).toBe(true)
    expect(env.IMAGE_SEARCH_BUDGET_MS).toBe(8_000)
  })

  it.each(['999', '30001', 'abc'])('rejects budget %s', async (value) => {
    await expect(loadEnv({ IMAGE_SEARCH_BUDGET_MS: value })).rejects.toThrow()
  })
})
