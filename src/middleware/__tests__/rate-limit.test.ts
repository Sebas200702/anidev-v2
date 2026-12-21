/**
 * Tests for the rate-limit service.
 *
 * @module middleware/rate-limit/service-test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { evalMock } = vi.hoisted(() => ({ evalMock: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))

const {
  enforceMemoryRateLimit,
  enforceRateLimit,
  getMemoryRateLimiterSize,
  MEDIA_CACHE_HIT_RATE_LIMIT,
  getClientIp,
  resetMemoryRateLimiter,
  resolveRateLimit,
} = await import('@middleware/rate-limit')

const requestWithHeaders = (headers: Record<string, string>): Request =>
  new Request('https://anidev.app/media/x', { headers })

beforeEach(() => {
  vi.clearAllMocks()
  resetMemoryRateLimiter()
})

describe('enforceRateLimit', () => {
  it('allows requests under threshold using one atomic eval per key', async () => {
    evalMock.mockResolvedValue([1, 60])
    const result = await enforceRateLimit(['rl:gen:1.2.3.4'], 60)
    expect(result).toEqual({ allowed: true, retryAfter: 0 })
    expect(evalMock).toHaveBeenCalledTimes(1)
    expect(evalMock.mock.calls[0][0]).toContain('EXPIRE')
  })

  it('blocks after threshold with Retry-After from the real TTL', async () => {
    evalMock.mockResolvedValue([61, 12])
    const result = await enforceRateLimit(['rl:gen:1.2.3.4'], 60)
    expect(result).toEqual({ allowed: false, retryAfter: 12 })
  })

  it('never reports a Retry-After below 1 when blocked', async () => {
    evalMock.mockResolvedValue([61, -1])
    const result = await enforceRateLimit(['rl:gen:1.2.3.4'], 60)
    expect(result).toEqual({ allowed: false, retryAfter: 1 })
  })

  it('uses the longest TTL across blocked keys', async () => {
    evalMock.mockResolvedValueOnce([61, 5]).mockResolvedValueOnce([99, 40])
    const result = await enforceRateLimit(['a', 'b'], 60)
    expect(result).toEqual({ allowed: false, retryAfter: 40 })
  })

  it('fails open when cache is down', async () => {
    evalMock.mockRejectedValue(new Error('down'))
    const result = await enforceRateLimit(['rl:gen:1.2.3.4'], 60)
    expect(result.allowed).toBe(true)
  })
})

describe('resolveRateLimit', () => {
  it('returns null for non-limited paths', () => {
    expect(resolveRateLimit('/', '1.2.3.4')).toBeNull()
    expect(resolveRateLimit('/dashboard', '1.2.3.4')).toBeNull()
    expect(resolveRateLimit('/api/health', '1.2.3.4')).toBeNull()
    expect(resolveRateLimit('/api/health/readiness', '1.2.3.4')).toBeNull()
  })

  it('gives /og only the high in-memory request ceiling, like /media', () => {
    expect(resolveRateLimit('/og/anime/1.png', '1.2.3.4')).toEqual(
      resolveRateLimit('/media/x', '1.2.3.4')
    )
    expect(resolveRateLimit('/og/anime/1.png', '1.2.3.4')).toEqual({
      keys: ['rl:media-hit:1.2.3.4'],
      limit: expect.any(Number),
      store: 'memory',
    })
  })

  it('gives /media only the high in-memory request ceiling, never the miss budget', () => {
    expect(resolveRateLimit('/media/x', '1.2.3.4')).toEqual({
      keys: ['rl:media-hit:1.2.3.4'],
      limit: MEDIA_CACHE_HIT_RATE_LIMIT,
      store: 'memory',
    })
    expect(MEDIA_CACHE_HIT_RATE_LIMIT).toBe(3000)
  })

  it('keeps the general, auth and upload buckets unchanged', () => {
    expect(resolveRateLimit('/api/anime', '1.2.3.4')).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: 60,
    })
    expect(resolveRateLimit('/api/auth/login', '1.2.3.4')).toEqual({
      keys: ['rl:auth:ip:1.2.3.4'],
      limit: 10,
    })
    expect(resolveRateLimit('/api/auth/register', '1.2.3.4')).toEqual({
      keys: ['rl:auth:ip:1.2.3.4'],
      limit: 10,
    })
    expect(resolveRateLimit('/api/user/u1/avatar', '1.2.3.4', 'PUT')).toEqual({
      keys: ['rl:upload:1.2.3.4'],
      limit: 10,
    })
  })
})

describe('getClientIp', () => {
  it('prefers cf-connecting-ip — the authoritative visitor IP behind Cloudflare', () => {
    const request = requestWithHeaders({
      'cf-connecting-ip': '203.0.113.7',
      'x-forwarded-for': '198.51.100.1, 172.71.0.5',
      'x-real-ip': '198.51.100.2',
    })
    expect(getClientIp(request)).toBe('203.0.113.7')
  })

  it('uses the first x-forwarded-for entry when Cloudflare is not in front', () => {
    const request = requestWithHeaders({
      'x-forwarded-for': '198.51.100.1, 172.71.0.5',
    })
    expect(getClientIp(request)).toBe('198.51.100.1')
  })

  it('falls back to x-real-ip and then loopback', () => {
    expect(
      getClientIp(requestWithHeaders({ 'x-real-ip': '198.51.100.3' }))
    ).toBe('198.51.100.3')
    expect(getClientIp(requestWithHeaders({}))).toBe('127.0.0.1')
  })
})

describe('resolveRateLimit uploads', () => {
  it.each(['/api/user/u1/avatar', '/api/user/u1/banner'])(
    'puts PUT %s in the upload bucket (10/min)',
    (pathname) => {
      expect(resolveRateLimit(pathname, '1.2.3.4', 'PUT')).toEqual({
        keys: ['rl:upload:1.2.3.4'],
        limit: 10,
      })
    }
  )

  it.each([
    ['/api/user/u1/avatar', 'DELETE'],
    ['/api/user/u1/avatar/character', 'PUT'],
    ['/api/user/u1/banner/anime', 'PUT'],
    ['/api/user/u1', 'PUT'],
  ])('keeps %s %s in the general bucket', (pathname, method) => {
    expect(resolveRateLimit(pathname, '1.2.3.4', method)?.keys).toEqual([
      'rl:gen:1.2.3.4',
    ])
  })
})

describe('resolveRateLimit list import', () => {
  it('puts POST /api/user/lists/import in the import bucket (5/min)', () => {
    expect(
      resolveRateLimit('/api/user/lists/import', '1.2.3.4', 'POST')
    ).toEqual({ keys: ['rl:import:1.2.3.4'], limit: 5 })
  })

  it('also limits the trailing-slash form of the import path', () => {
    expect(
      resolveRateLimit('/api/user/lists/import/', '1.2.3.4', 'POST')
    ).toEqual({ keys: ['rl:import:1.2.3.4'], limit: 5 })
  })

  it.each([
    ['/api/user/lists/import', 'GET'],
    ['/api/user/lists', 'POST'],
    ['/api/user/lists', 'PUT'],
    ['/api/user/lists/import/extra', 'POST'],
  ])('keeps %s %s in the general bucket', (pathname, method) => {
    expect(resolveRateLimit(pathname, '1.2.3.4', method)).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: 60,
    })
  })
})

describe('resolveRateLimit crowd scene contribution (S29)', () => {
  it('puts the session route in rl:scene-session (30/min)', () => {
    expect(
      resolveRateLimit('/api/scene/contribute/session', '1.2.3.4', 'POST')
    ).toEqual({ keys: ['rl:scene-session:1.2.3.4'], limit: 30 })
  })

  it('puts the batch route in rl:scene-batch (20/min), slash form too', () => {
    expect(
      resolveRateLimit('/api/scene/contribute/batch', '1.2.3.4', 'POST')
    ).toEqual({ keys: ['rl:scene-batch:1.2.3.4'], limit: 20 })
    expect(
      resolveRateLimit('/api/scene/contribute/batch/', '1.2.3.4', 'POST')
    ).toEqual({ keys: ['rl:scene-batch:1.2.3.4'], limit: 20 })
  })

  it.each([
    ['/api/scene/contribute/session', 'GET'],
    ['/api/scene/contribute/batch', 'PUT'],
    ['/api/scene/contribute/batch/extra', 'POST'],
  ])('keeps %s %s in the general bucket', (pathname, method) => {
    expect(resolveRateLimit(pathname, '1.2.3.4', method)).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: 60,
    })
  })
})

describe('enforceMemoryRateLimit', () => {
  it('allows requests up to the limit and blocks over threshold with Retry-After', () => {
    const start = 1_000_000
    expect(enforceMemoryRateLimit(['rl:media-hit:1.1.1.1'], 2, start)).toEqual({
      allowed: true,
      retryAfter: 0,
    })
    expect(
      enforceMemoryRateLimit(['rl:media-hit:1.1.1.1'], 2, start + 5_000)
    ).toEqual({
      allowed: true,
      retryAfter: 0,
    })
    expect(
      enforceMemoryRateLimit(['rl:media-hit:1.1.1.1'], 2, start + 10_000)
    ).toEqual({
      allowed: false,
      retryAfter: 50,
    })
    expect(evalMock).not.toHaveBeenCalled()
  })

  it('resets the window after 60 seconds', () => {
    const start = 2_000_000
    enforceMemoryRateLimit(['rl:media-hit:2.2.2.2'], 1, start)
    expect(
      enforceMemoryRateLimit(['rl:media-hit:2.2.2.2'], 1, start + 1_000).allowed
    ).toBe(false)
    expect(
      enforceMemoryRateLimit(['rl:media-hit:2.2.2.2'], 1, start + 60_000)
    ).toEqual({ allowed: true, retryAfter: 0 })
  })

  it('caps tracked entries at maxEntries by pruning expired and evicting oldest', () => {
    const start = 3_000_000
    for (let i = 0; i < 5; i++) {
      enforceMemoryRateLimit([`rl:media-hit:10.0.0.${i}`], 100, start, 3)
    }
    expect(getMemoryRateLimiterSize()).toBe(3)
  })
})
