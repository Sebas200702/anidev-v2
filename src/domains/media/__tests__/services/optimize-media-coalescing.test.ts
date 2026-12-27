/**
 * Tests for request coalescing, background cache writes and the queue-overflow
 * fallback of {@link optimizeMedia}.
 *
 * @module domains/media/__tests__/services/optimize-media-coalescing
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
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
  },
}))
vi.mock('@lib/cache', async () => ({
  withCache: (await import('@lib/cache/cache-store')).withCache,
  singleFlight: (await import('@lib/cache/single-flight')).singleFlight,
}))
vi.mock('@media/utils/image/optimize-util', () => ({
  normalizeOptimizeOptions: (o: unknown) => o,
}))

const {
  cacheGet,
  cacheSet,
  resolveMediaCandidates,
  fetchImageBuffer,
  optimize,
  isQueueFull,
} = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  resolveMediaCandidates: vi.fn(),
  fetchImageBuffer: vi.fn(),
  optimize: vi.fn(),
  isQueueFull: vi.fn(),
}))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { key: () => 'k', get: cacheGet, set: cacheSet },
}))
vi.mock('@media/services/resolve-media', () => ({ resolveMediaCandidates }))
vi.mock('@media/services/fetch-image-buffer', () => ({ fetchImageBuffer }))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: optimize,
}))
vi.mock('@media/utils/image/concurrency-limit', () => ({
  isOptimizationQueueFull: isQueueFull,
  isOptimizationBacklogFull: () => false,
}))

const { logger } = await import('@utils/logger-util')
const { optimizeMedia } = await import('@media/services/optimize-media')

const path: SemanticMediaPath = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.LARGE,
  mediaId: 1,
}
const optimized = { buffer: Buffer.from('opt'), mimeType: 'image/webp' }
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

beforeEach(() => {
  vi.resetAllMocks()
  cacheGet.mockResolvedValue(null)
  cacheSet.mockResolvedValue(undefined)
  isQueueFull.mockReturnValue(false)
  resolveMediaCandidates.mockResolvedValue([{ src: 'https://cdn/a.jpg' }])
  fetchImageBuffer.mockResolvedValue(jpeg)
  optimize.mockResolvedValue(optimized)
})

describe('optimizeMedia coalescing', () => {
  it('runs one fetch and one optimization for concurrent identical calls', async () => {
    const onCacheMiss = vi.fn().mockResolvedValue(undefined)

    const results = await Promise.all(
      Array.from({ length: 5 }, () => optimizeMedia(path, {}, { onCacheMiss }))
    )

    expect(fetchImageBuffer).toHaveBeenCalledTimes(1)
    expect(optimize).toHaveBeenCalledTimes(1)
    expect(cacheSet).toHaveBeenCalledTimes(1)
    expect(onCacheMiss).toHaveBeenCalledTimes(1)
    for (const result of results) expect(result).toEqual(optimized)
  })

  it('gives every waiter the same flags as the leader', async () => {
    resolveMediaCandidates.mockResolvedValue([
      { src: 'http://localhost/placeholder.webp' },
    ])

    const results = await Promise.all([
      optimizeMedia(path),
      optimizeMedia(path),
    ])

    for (const result of results) expect(result.isPlaceholder).toBe(true)
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('shares a failure and lets the next call retry', async () => {
    fetchImageBuffer.mockRejectedValueOnce(new Error('down'))

    const settled = await Promise.allSettled([
      optimizeMedia(path),
      optimizeMedia(path),
    ])
    expect(settled.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(fetchImageBuffer).toHaveBeenCalledTimes(1)

    fetchImageBuffer.mockResolvedValue(jpeg)
    await expect(optimizeMedia(path)).resolves.toEqual(optimized)
  })
})

describe('optimizeMedia leader rate limit', () => {
  it('lets a waiter retry and succeed when the leader is rate-limited', async () => {
    const leaderMiss = vi.fn().mockRejectedValue(new RateLimitedError(9))
    const waiterMiss = vi.fn().mockResolvedValue(undefined)

    const [leader, waiter] = await Promise.allSettled([
      optimizeMedia(path, {}, { onCacheMiss: leaderMiss }),
      optimizeMedia(path, {}, { onCacheMiss: waiterMiss }),
    ])

    expect(leader.status).toBe('rejected')
    expect((leader as PromiseRejectedResult).reason).toBeInstanceOf(
      RateLimitedError
    )
    expect(waiter).toEqual({ status: 'fulfilled', value: optimized })
    expect(waiterMiss).toHaveBeenCalledTimes(1)
  })

  it('propagates a non-rate-limit leader error to waiters', async () => {
    const waiterMiss = vi.fn().mockResolvedValue(undefined)
    const leaderMiss = vi.fn().mockRejectedValue(new Error('boom'))

    const settled = await Promise.allSettled([
      optimizeMedia(path, {}, { onCacheMiss: leaderMiss }),
      optimizeMedia(path, {}, { onCacheMiss: waiterMiss }),
    ])

    expect(settled.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(waiterMiss).not.toHaveBeenCalled()
  })

  it('does not retry the leader itself', async () => {
    const onCacheMiss = vi.fn().mockRejectedValue(new RateLimitedError(9))

    await expect(
      optimizeMedia(path, {}, { onCacheMiss })
    ).rejects.toBeInstanceOf(RateLimitedError)
    expect(onCacheMiss).toHaveBeenCalledTimes(1)
  })
})

describe('optimizeMedia normal path', () => {
  it('serves a hit without fetching or optimizing', async () => {
    cacheGet.mockResolvedValue(optimized)

    await expect(optimizeMedia(path)).resolves.toBe(optimized)
    expect(fetchImageBuffer).not.toHaveBeenCalled()
    expect(optimize).not.toHaveBeenCalled()
  })

  it('caches a normal miss without waiting for the write', async () => {
    cacheSet.mockReturnValue(new Promise(() => {}))

    await expect(optimizeMedia(path)).resolves.toEqual(optimized)
    expect(cacheSet).toHaveBeenCalledTimes(1)
  })

  it('does not fail the response when the background write rejects', async () => {
    cacheSet.mockRejectedValue(new Error('disk full'))

    await expect(optimizeMedia(path)).resolves.toEqual(optimized)
  })
})

describe('optimizeMedia queue overflow', () => {
  beforeEach(() => isQueueFull.mockReturnValue(true))

  it('serves the original bytes, flagged and uncached, when the queue is full', async () => {
    const result = await optimizeMedia(path)

    expect(result).toEqual({
      buffer: jpeg,
      mimeType: 'image/jpeg',
      isDegraded: true,
    })
    expect(optimize).not.toHaveBeenCalled()
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('never degrades a tiny width: it stays on the queued path', async () => {
    await expect(optimizeMedia(path, { width: 16 })).resolves.toEqual(optimized)
    expect(optimize).toHaveBeenCalledTimes(1)
  })

  it('warns with the size when it degrades', async () => {
    await optimizeMedia(path, { width: 320 })

    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ bytes: jpeg.length, width: 320 }),
      expect.stringContaining('serving original')
    )
  })

  it('keeps the queued path when the format is unknown', async () => {
    fetchImageBuffer.mockResolvedValue(Buffer.from('not an image'))

    await expect(optimizeMedia(path)).resolves.toEqual(optimized)
    expect(optimize).toHaveBeenCalledTimes(1)
  })

  it('keeps the queued path when the original is over 2 MiB', async () => {
    fetchImageBuffer.mockResolvedValue(
      Buffer.concat([jpeg, Buffer.alloc(2 * 1024 * 1024)])
    )

    await expect(optimizeMedia(path)).resolves.toEqual(optimized)
    expect(optimize).toHaveBeenCalledTimes(1)
  })
})
