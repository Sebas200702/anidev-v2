/**
 * Unit tests for the manga page-image rate-limit bucket.
 *
 * @module middleware/__tests__/manga-image-rate-limit
 * @remarks
 * A chapter is dozens of image requests, so `/api/manga/image/*` gets its own
 * high per-IP bucket instead of draining the general API budget.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))

const {
  resolveRateLimit,
  MANGA_IMAGE_RATE_LIMIT,
  MANGA_THUMB_RATE_LIMIT,
  GENERAL_RATE_LIMIT,
} = await import('@middleware/rate-limit')

describe('resolveRateLimit for /api/manga/image', () => {
  it('puts page images in their own per-IP bucket with the high budget', () => {
    expect(resolveRateLimit('/api/manga/image/abc.def', '1.2.3.4')).toEqual({
      keys: ['rl:manga-img:1.2.3.4'],
      limit: MANGA_IMAGE_RATE_LIMIT,
    })
    expect(MANGA_IMAGE_RATE_LIMIT).toBeGreaterThan(GENERAL_RATE_LIMIT)
  })

  it('puts the page thumbnail redirect in its own, smaller bucket', () => {
    expect(resolveRateLimit('/api/manga/13/page-thumb', '1.2.3.4')).toEqual({
      keys: ['rl:manga-thumb:1.2.3.4'],
      limit: MANGA_THUMB_RATE_LIMIT,
    })
    expect(MANGA_THUMB_RATE_LIMIT).toBeLessThan(MANGA_IMAGE_RATE_LIMIT)
  })

  it('keeps the other manga API routes in the general bucket', () => {
    expect(resolveRateLimit('/api/manga/13/chapters', '1.2.3.4')).toEqual({
      keys: ['rl:gen:1.2.3.4'],
      limit: GENERAL_RATE_LIMIT,
    })
  })
})
