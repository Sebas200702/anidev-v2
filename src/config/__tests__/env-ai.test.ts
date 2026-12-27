/**
 * Tests for the optional AI provider keys in {@link module:config/env}.
 *
 * @module config/__tests__/env-ai
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const AI_KEYS = [
  'AI_GROQ_API_KEY',
  'AI_CLOUDFLARE_ACCOUNT_ID',
  'AI_CLOUDFLARE_API_TOKEN',
  'AI_OPENROUTER_API_KEY',
  'AI_GEMINI_API_KEY',
  'AI_ZAI_API_KEY',
  'AI_REQUESTY_API_KEY',
  'AI_COHERE_API_KEY',
  'AI_SAMBANOVA_API_KEY',
  'AI_NVIDIA_API_KEY',
  'AI_KILO_API_KEY',
] as const

const loadEnv = async (overrides: Record<string, string> = {}) => {
  vi.resetModules()
  const values = {
    DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'a'.repeat(32),
    ...Object.fromEntries(AI_KEYS.map((key) => [key, ''])),
    ...overrides,
  }
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value)
  return import('@config/env')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('env AI_*', () => {
  it('boots with every AI key empty', async () => {
    const { env } = await loadEnv()
    for (const key of AI_KEYS) expect(env[key]).toBeUndefined()
  })

  it('accepts each provider on its own', async () => {
    const { env } = await loadEnv({
      AI_GROQ_API_KEY: 'g',
      AI_OPENROUTER_API_KEY: 'o',
      AI_CLOUDFLARE_ACCOUNT_ID: 'acc',
      AI_CLOUDFLARE_API_TOKEN: 't',
    })
    expect(env.AI_GROQ_API_KEY).toBe('g')
    expect(env.AI_CLOUDFLARE_ACCOUNT_ID).toBe('acc')
  })

  it.each(AI_KEYS.slice(4))('reads %s', async (key) => {
    const { env } = await loadEnv({ [key]: 'k' })
    expect(env[key]).toBe('k')
  })

  it.each(['AI_CLOUDFLARE_ACCOUNT_ID', 'AI_CLOUDFLARE_API_TOKEN'])(
    'fails fast when only %s is set',
    async (key) => {
      await expect(loadEnv({ [key]: 'x' })).rejects.toThrow()
    }
  )
})
