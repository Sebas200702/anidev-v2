/**
 * Unit tests for the party-rooms rate-limit bucket.
 *
 * @module middleware/__tests__/party-rate-limit
 * @remarks
 * Heartbeats (every 25 s), commands (a scrub can burst several `seek`s) and the
 * SSE reconnects of every member behind one NAT would drain the general 60/min
 * budget, so `/api/party-rooms` gets its own per-IP bucket.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))

const { resolveRateLimit, PARTY_RATE_LIMIT, GENERAL_RATE_LIMIT } = await import(
  '@middleware/rate-limit'
)

describe('resolveRateLimit for /api/party-rooms', () => {
  it('puts every party route in one per-IP bucket above the general budget', () => {
    for (const [path, method] of [
      ['/api/party-rooms', 'GET'],
      ['/api/party-rooms', 'POST'],
      ['/api/party-rooms/time', 'GET'],
      ['/api/party-rooms/ABCD2345/commands', 'POST'],
      ['/api/party-rooms/ABCD2345/heartbeat', 'POST'],
      ['/api/party-rooms/ABCD2345/events', 'GET'],
    ]) {
      expect(resolveRateLimit(path, '1.2.3.4', method)).toEqual({
        keys: ['rl:party:1.2.3.4'],
        limit: PARTY_RATE_LIMIT,
      })
    }
    expect(PARTY_RATE_LIMIT).toBeGreaterThan(GENERAL_RATE_LIMIT)
  })

  it('does not capture look-alike prefixes', () => {
    expect(resolveRateLimit('/api/party-roomsXYZ', '1.2.3.4')).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: GENERAL_RATE_LIMIT,
    })
  })

  it('leaves the other buckets untouched', () => {
    expect(resolveRateLimit('/api/anime/1', '1.2.3.4')).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: GENERAL_RATE_LIMIT,
    })
    expect(resolveRateLimit('/api/health', '1.2.3.4')).toBeNull()
  })
})
