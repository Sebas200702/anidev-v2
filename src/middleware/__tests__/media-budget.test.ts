/**
 * Tests for the `/media` cache-miss budget.
 *
 * @module middleware/__tests__/media-budget
 * @remarks
 * Only work that reaches the origin/optimizer (cache misses) or is rejected as
 * invalid (`400`) spends the strict `rl:media:<ip>` budget. Redis is mocked;
 * `enforceRateLimit` keeps its fail-open contract.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIRoute } from 'astro'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { evalMock } = vi.hoisted(() => ({ evalMock: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))

const { chargeMediaMiss, withMediaMissBudget, MEDIA_RATE_LIMIT } = await import(
  '@middleware/rate-limit'
)
const { RateLimitedError } = await import('@shared/errors/app-error')

const IP = '203.0.113.9'

const context = () =>
  ({
    request: new Request('http://localhost/media/x', {
      headers: { 'cf-connecting-ip': IP },
    }),
  }) as unknown as Parameters<APIRoute>[0]

const routeReturning = (status: number): APIRoute =>
  vi.fn(async () => new Response('body', { status }))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('chargeMediaMiss', () => {
  it('spends one unit of the strict rl:media:<ip> budget (300/min)', async () => {
    evalMock.mockResolvedValue([1, 60])
    await expect(chargeMediaMiss(IP)).resolves.toBeUndefined()
    expect(evalMock).toHaveBeenCalledTimes(1)
    expect(evalMock.mock.calls[0][2]).toBe(`rl:media:${IP}`)
    expect(MEDIA_RATE_LIMIT).toBe(300)
  })

  it('throws RateLimitedError with the bucket TTL once over budget', async () => {
    evalMock.mockResolvedValue([MEDIA_RATE_LIMIT + 1, 17])
    const error = await chargeMediaMiss(IP).catch((caught) => caught)
    expect(error).toBeInstanceOf(RateLimitedError)
    expect(error.retryAfterSeconds).toBe(17)
  })

  it('fails open when the cache backend is down', async () => {
    evalMock.mockRejectedValue(new Error('down'))
    await expect(chargeMediaMiss(IP)).resolves.toBeUndefined()
  })
})

describe('withMediaMissBudget', () => {
  it('does not charge successful responses', async () => {
    const response = await withMediaMissBudget(routeReturning(200))(context())
    expect(response.status).toBe(200)
    expect(evalMock).not.toHaveBeenCalled()
  })

  it('charges rejected (400) requests against the miss budget', async () => {
    evalMock.mockResolvedValue([1, 60])
    const response = await withMediaMissBudget(routeReturning(400))(context())
    expect(response.status).toBe(400)
    expect(evalMock.mock.calls[0][2]).toBe(`rl:media:${IP}`)
  })

  it('answers 429 RATE_LIMITED with Retry-After once invalid requests exhaust the budget', async () => {
    evalMock.mockResolvedValue([MEDIA_RATE_LIMIT + 1, 42])
    const response = await withMediaMissBudget(routeReturning(400))(context())
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('42')
    await expect(response.json()).resolves.toEqual({
      data: null,
      status: 429,
      error: 'Too many requests',
      code: 'RATE_LIMITED',
      meta: {},
    })
  })
})
