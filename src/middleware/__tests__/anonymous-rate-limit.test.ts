/**
 * Rate-limit bucket of `POST /api/auth/anonymous`.
 *
 * @module middleware/__tests__/anonymous-rate-limit
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))

const { resolveRateLimit, ANONYMOUS_SIGN_IN_RATE_LIMIT } = await import(
  '@middleware/rate-limit'
)

describe('resolveRateLimit for anonymous sign-in', () => {
  it('gives the anonymous endpoint its own strict per-IP bucket', () => {
    expect(resolveRateLimit('/api/auth/anonymous', '1.2.3.4', 'POST')).toEqual({
      keys: ['rl:anon:1.2.3.4'],
      limit: ANONYMOUS_SIGN_IN_RATE_LIMIT,
    })
    expect(ANONYMOUS_SIGN_IN_RATE_LIMIT).toBeLessThanOrEqual(10)
  })

  it('does not share the credential bucket', () => {
    const login = resolveRateLimit('/api/auth/login', '1.2.3.4', 'POST')
    expect(login?.keys).toEqual(['rl:auth:ip:1.2.3.4'])
  })
})
