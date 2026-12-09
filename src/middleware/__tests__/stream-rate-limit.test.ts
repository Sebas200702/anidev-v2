/**
 * Unit tests for the streaming rate-limit buckets (owner decision #3).
 *
 * @module middleware/__tests__/stream-rate-limit
 * @remarks
 * `/api/stream` is rate-limited with split buckets: the manifest shape
 * (`{sourceId}/{expiry}/{hmac}`) gets the manifest budget, every deeper
 * rewritten sub-request gets the higher segment budget because hls.js fetches
 * hundreds of segments per playback.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { evalMock } = vi.hoisted(() => ({ evalMock: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))

const {
  resolveRateLimit,
  STREAM_MANIFEST_RATE_LIMIT,
  STREAM_SEGMENT_RATE_LIMIT,
} = await import('@middleware/rate-limit')

beforeEach(() => {
  vi.clearAllMocks()
})

const HMAC = 'a'.repeat(64)

describe('resolveRateLimit for /api/stream', () => {
  it('puts the manifest shape in the manifest bucket', () => {
    expect(
      resolveRateLimit(`/api/stream/42/1700086400/${HMAC}`, '1.2.3.4')
    ).toEqual({
      keys: ['rl:stream-manifest:1.2.3.4'],
      limit: STREAM_MANIFEST_RATE_LIMIT,
    })
  })

  it('puts rewritten sub-requests in the segment bucket with the higher budget', () => {
    expect(
      resolveRateLimit(
        `/api/stream/42/1700086400/${HMAC}/seg/zTlM7GtoUrCgk4IJEESVkQ`,
        '1.2.3.4'
      )
    ).toEqual({
      keys: ['rl:stream-segment:1.2.3.4'],
      limit: STREAM_SEGMENT_RATE_LIMIT,
    })
    expect(STREAM_SEGMENT_RATE_LIMIT).toBeGreaterThan(
      STREAM_MANIFEST_RATE_LIMIT
    )
  })

  it('keeps the segments bucket per IP so one viewer cannot exhaust another', () => {
    expect(
      resolveRateLimit(
        `/api/stream/42/1700086400/${HMAC}/pl/zTlM7GtoUrCgk4IJEESVkQ`,
        '5.6.7.8'
      )?.keys
    ).toEqual(['rl:stream-segment:5.6.7.8'])
  })

  it('does not leak the general bucket for stream paths', () => {
    const resolved = resolveRateLimit(
      `/api/stream/42/1700086400/${HMAC}`,
      '1.2.3.4'
    )
    expect(resolved?.keys[0]).not.toContain('rl:gen:')
  })
})
