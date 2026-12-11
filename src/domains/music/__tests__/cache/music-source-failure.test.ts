/**
 * Tests for {@link musicSourceFailureCache}.
 *
 * @module domains/music/__tests__/cache/music-source-failure
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const c = vi.hoisted(() => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))
vi.mock('@lib/cache', () => ({
  cacheGet: c.cacheGet,
  cacheSet: c.cacheSet,
  CacheTtl: { VeryShort: 300 },
}))

const { musicSourceFailureCache } = await import(
  '@music/cache/music-source-failure'
)

beforeEach(() => vi.resetAllMocks())

describe('musicSourceFailureCache', () => {
  it('sets a short-lived music-src-fail key', async () => {
    await musicSourceFailureCache.mark(9)
    expect(c.cacheSet).toHaveBeenCalledWith('music-src-fail:9', true, {
      ttlSeconds: 300,
    })
  })

  it('reports a recent failure only when the key exists', async () => {
    c.cacheGet.mockResolvedValueOnce(true).mockResolvedValueOnce(null)
    expect(await musicSourceFailureCache.has(9)).toBe(true)
    expect(await musicSourceFailureCache.has(9)).toBe(false)
    expect(c.cacheGet).toHaveBeenCalledWith('music-src-fail:9')
  })
})
