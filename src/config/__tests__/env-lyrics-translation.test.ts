/**
 * Tests for the optional lyrics translation variables in {@link module:config/env}.
 *
 * @module config/__tests__/env-lyrics-translation
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const baseEnv = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
  REDIS_URL: 'redis://localhost:6379',
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
  S3_ENDPOINT: '',
  S3_BUCKET: '',
  S3_ACCESS_KEY_ID: '',
  S3_SECRET_ACCESS_KEY: '',
  S3_PUBLIC_URL: '',
  LYRICS_TRANSLATION_URL: '',
  LYRICS_TRANSLATION_API_KEY: '',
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

describe('env LYRICS_TRANSLATION_*', () => {
  it('leaves translation disabled when unset', async () => {
    const { env } = await loadEnv()
    expect(env.LYRICS_TRANSLATION_URL).toBeUndefined()
    expect(env.LYRICS_TRANSLATION_API_KEY).toBeUndefined()
  })

  it('accepts the url alone or with an api key', async () => {
    const url = 'http://localhost:5000'
    expect((await loadEnv({ LYRICS_TRANSLATION_URL: url })).env).toMatchObject({
      LYRICS_TRANSLATION_URL: url,
    })
    const both = await loadEnv({
      LYRICS_TRANSLATION_URL: url,
      LYRICS_TRANSLATION_API_KEY: 'k',
    })
    expect(both.env.LYRICS_TRANSLATION_API_KEY).toBe('k')
  })

  it('rejects an api key without a url', async () => {
    await expect(loadEnv({ LYRICS_TRANSLATION_API_KEY: 'k' })).rejects.toThrow()
  })
})
