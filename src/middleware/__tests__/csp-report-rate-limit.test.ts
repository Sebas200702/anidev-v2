/**
 * `POST /api/csp-report` has its own rate-limit bucket.
 *
 * @module middleware/__tests__/csp-report-rate-limit
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { evalMock } = vi.hoisted(() => ({ evalMock: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))

const {
  CSP_REPORT_RATE_LIMIT,
  createRateLimitedResponse,
  enforceRateLimit,
  GENERAL_RATE_LIMIT,
  resolveRateLimit,
} = await import('@middleware/rate-limit')

beforeEach(() => vi.clearAllMocks())

describe('csp-report bucket', () => {
  it('is separate from the general API bucket, per IP', () => {
    expect(resolveRateLimit('/api/csp-report', '1.2.3.4', 'POST')).toEqual({
      keys: ['rl:csp-report:1.2.3.4'],
      limit: CSP_REPORT_RATE_LIMIT,
    })
    expect(
      resolveRateLimit('/api/csp-report/', '1.2.3.4', 'POST')?.keys
    ).toEqual(['rl:csp-report:1.2.3.4'])
    expect(CSP_REPORT_RATE_LIMIT).not.toBe(GENERAL_RATE_LIMIT)
  })

  it('answers 429 once the bucket is spent', async () => {
    const { keys, limit } = resolveRateLimit(
      '/api/csp-report',
      '1.2.3.4',
      'POST'
    ) as { keys: string[]; limit: number }
    evalMock.mockResolvedValue([limit + 1, 30])
    const result = await enforceRateLimit(keys, limit)
    expect(result).toEqual({ allowed: false, retryAfter: 30 })
    expect(createRateLimitedResponse(result.retryAfter).status).toBe(429)
  })
})
