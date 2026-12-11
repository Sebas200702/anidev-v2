/**
 * Tests for {@link musicPreviewCache}.
 *
 * @module domains/music/__tests__/cache/music-preview
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const c = vi.hoisted(() => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))
vi.mock('@lib/cache', () => ({
  cacheGet: c.cacheGet,
  cacheSet: c.cacheSet,
  CacheTtl: { VeryShort: 300, Short: 1800 },
}))

const { musicPreviewCache } = await import('@music/cache/music-preview')

beforeEach(() => vi.resetAllMocks())

describe('musicPreviewCache', () => {
  it('stores previews under music-preview:<id> with the short TTL', async () => {
    await musicPreviewCache.set(9, [])
    expect(c.cacheSet).toHaveBeenCalledWith('music-preview:9', [], {
      ttlSeconds: 1800,
    })
  })

  it('stores failures with the very short TTL', async () => {
    await musicPreviewCache.set(9, [], 'failure')
    expect(c.cacheSet).toHaveBeenCalledWith('music-preview:9', [], {
      ttlSeconds: 300,
    })
  })

  it('returns undefined on a miss and the list on a hit', async () => {
    c.cacheGet.mockResolvedValueOnce(null).mockResolvedValueOnce([])
    expect(await musicPreviewCache.get(9)).toBeUndefined()
    expect(await musicPreviewCache.get(9)).toEqual([])
    expect(c.cacheGet).toHaveBeenCalledWith('music-preview:9')
  })
})
