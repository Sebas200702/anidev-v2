/**
 * Degraded marker of the full anime payload: a flag next to the cached copy.
 *
 * @module domains/anime/__tests__/cache/anime-full-degraded
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

await vi.hoisted(() => import('@/test-utils/cache-spies-env'))
import { cacheDel, cacheGet, cacheSet } from '@/test-utils/cache-spies-env'

const { animeFullCache } = await import('@anime/cache/anime-full')
const { CacheTtl } = await import('@lib/cache/config')

beforeEach(() => vi.clearAllMocks())

describe('animeFullCache degraded marker', () => {
  it('lives under the full key with a `:degraded` suffix', () => {
    expect(animeFullCache.degradedKey(1)).toBe(
      `${animeFullCache.key(1)}:degraded`
    )
  })

  it('marks degraded for the medium TTL', async () => {
    await animeFullCache.markDegraded(1)
    expect(cacheSet).toHaveBeenCalledWith('anime:full:v6:1:degraded', '1', {
      ttlSeconds: CacheTtl.Medium,
    })
  })

  it('clears the marker', async () => {
    await animeFullCache.clearDegraded(1)
    expect(cacheDel).toHaveBeenCalledWith('anime:full:v6:1:degraded')
  })

  it('reports degraded only when the marker exists', async () => {
    cacheGet.mockResolvedValueOnce('1')
    await expect(animeFullCache.isDegraded(1)).resolves.toBe(true)
    cacheGet.mockResolvedValueOnce(null)
    await expect(animeFullCache.isDegraded(1)).resolves.toBe(false)
  })
})
