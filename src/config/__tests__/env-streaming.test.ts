/**
 * Focused env tests for the streaming additions in `src/config/env.ts`.
 *
 * @module config/__tests__/env-streaming
 * @remarks
 * Mirrors the stub-and-reimport pattern of `env.test.ts`. `STREAM_SIGNING_SECRET`
 * is optional all-or-none (unset → the stream route answers
 * `404 STREAM_NOT_CONFIGURED`, deploy never crashes); `MIRURO_SEAL_KEY` falls
 * back to the miruro SSR key captured 2026-12-08 and must stay 32 hex chars.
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
  const full = { ...baseEnv, ...overrides }
  for (const [key, value] of Object.entries(full)) {
    vi.stubEnv(key, value === undefined ? '' : String(value))
  }
  return import('@config/env')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('env STREAM_SIGNING_SECRET (optional all-or-none)', () => {
  it('stays undefined when unset — no crash, route decides the posture', async () => {
    const { env } = await loadEnv({ STREAM_SIGNING_SECRET: undefined })
    expect(env.STREAM_SIGNING_SECRET).toBeUndefined()
  })

  it('treats an empty string as unset (compose forwards empty vars)', async () => {
    const { env } = await loadEnv({ STREAM_SIGNING_SECRET: '' })
    expect(env.STREAM_SIGNING_SECRET).toBeUndefined()
  })

  it('keeps the value when set', async () => {
    const { env } = await loadEnv({ STREAM_SIGNING_SECRET: 'x'.repeat(40) })
    expect(env.STREAM_SIGNING_SECRET).toBe('x'.repeat(40))
  })
})

describe('env MIRURO_SEAL_KEY', () => {
  it('defaults to the captured miruro SSR key', async () => {
    const { env } = await loadEnv({ MIRURO_SEAL_KEY: undefined })
    expect(env.MIRURO_SEAL_KEY).toBe('a54d389c18527d9fd3e7f0643e27edbe')
  })

  it('accepts an explicit override (rotation runbook)', async () => {
    const { env } = await loadEnv({ MIRURO_SEAL_KEY: 'b'.repeat(32) })
    expect(env.MIRURO_SEAL_KEY).toBe('b'.repeat(32))
  })

  it('fails fast at import for a malformed key', async () => {
    await expect(loadEnv({ MIRURO_SEAL_KEY: 'not-hex' })).rejects.toThrow()
  })
})
