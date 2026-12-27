/**
 * Tests for the cache-miss hook of {@link optimizeMedia}.
 *
 * @module domains/media/__tests__/services/optimize-media-miss-budget
 * @remarks
 * Uses a read-through `withCache` double that honours hits, so the hook is
 * proven to run only on the expensive path (resolve → fetch → optimize) and to
 * stop that path when it rejects.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RateLimitedError } from '@shared/errors/app-error'
import {
  MediaEntity,
  MediaSize,
  MediaType,
  type SemanticMediaPath,
} from '@media/types'

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: 'sig', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))

vi.mock('@media/repositories/episode-media', () => ({
  episodeMediaRepository: { findAnimeId: vi.fn() },
}))
vi.mock('@utils/logger-util', async () =>
  (await import('@/test-utils/optimize-media-mocks')).loggerMock()
)
vi.mock('@media/config', async () =>
  (await import('@/test-utils/optimize-media-mocks')).mediaConfigMock()
)
vi.mock('@lib/cache', () => ({
  withCache: async (opts: {
    getCache: () => Promise<unknown>
    compute: () => Promise<unknown>
  }) => (await opts.getCache()) ?? opts.compute(),
}))
vi.mock('@media/utils/image/optimize-util', () => ({
  normalizeOptimizeOptions: (o: unknown) => o,
}))

const { cacheGet, resolveMediaCandidates, fetchImageBuffer, optimize } =
  vi.hoisted(() => ({
    cacheGet: vi.fn(),
    resolveMediaCandidates: vi.fn(),
    fetchImageBuffer: vi.fn(),
    optimize: vi.fn(),
  }))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { key: () => 'k', get: cacheGet, set: vi.fn() },
}))
vi.mock('@media/services/resolve-media', () => ({ resolveMediaCandidates }))
vi.mock('@media/services/fetch-image-buffer', () => ({ fetchImageBuffer }))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: optimize,
}))

const { optimizeMedia } = await import('@media/services/optimize-media')

const path: SemanticMediaPath = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.LARGE,
  mediaId: 1,
}
const cached = { buffer: Buffer.from([1]), mimeType: 'image/webp' }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('optimizeMedia onCacheMiss', () => {
  it('does not charge the miss budget on a cache hit', async () => {
    cacheGet.mockResolvedValue(cached)
    const onCacheMiss = vi.fn()

    await expect(optimizeMedia(path, {}, { onCacheMiss })).resolves.toBe(cached)
    expect(onCacheMiss).not.toHaveBeenCalled()
    expect(resolveMediaCandidates).not.toHaveBeenCalled()
  })

  it('charges the miss budget before reaching the origin on a miss', async () => {
    cacheGet.mockResolvedValue(null)
    const order: string[] = []
    const onCacheMiss = vi.fn(async () => {
      order.push('charge')
    })
    resolveMediaCandidates.mockImplementation(async () => {
      order.push('resolve')
      return [{ src: 'https://cdn/a.jpg' }]
    })
    fetchImageBuffer.mockResolvedValue(Buffer.from([1]))
    optimize.mockResolvedValue(cached)

    await optimizeMedia(path, {}, { onCacheMiss })
    expect(order).toEqual(['charge', 'resolve'])
  })

  it('never fetches or optimizes when the miss is over budget', async () => {
    cacheGet.mockResolvedValue(null)
    const onCacheMiss = vi.fn().mockRejectedValue(new RateLimitedError(9))

    await expect(
      optimizeMedia(path, {}, { onCacheMiss })
    ).rejects.toBeInstanceOf(RateLimitedError)
    expect(resolveMediaCandidates).not.toHaveBeenCalled()
    expect(fetchImageBuffer).not.toHaveBeenCalled()
    expect(optimize).not.toHaveBeenCalled()
  })
})
