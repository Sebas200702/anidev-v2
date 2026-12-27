/**
 * Tests for {@link optimizeMedia}.
 *
 * @module domains/media/__tests__/services/optimize-media
 * @remarks
 * `withCache` is mocked to run `compute` and evaluate `shouldCache`. Covers the null-path
 * {@link InfraError}, the resolve→fetch→optimize happy path, and the placeholder short-circuit that
 * disables caching. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError, InfraError } from '@shared/errors/app-error'
import {
  MediaEntity,
  MediaSize,
  MediaType,
  type SemanticMediaPath,
} from '@media/types'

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

const { shouldCacheSpy } = vi.hoisted(() => ({ shouldCacheSpy: vi.fn() }))

vi.mock('@lib/cache', () => ({
  withCache: async (opts: {
    key: string
    getCache: () => Promise<unknown>
    setCache: (k: string, v: unknown) => Promise<unknown>
    compute: () => Promise<unknown>
    shouldCache?: (value: unknown) => boolean
  }) => {
    await opts.getCache()
    const value = await opts.compute()
    await opts.setCache(opts.key, value)
    shouldCacheSpy(opts.shouldCache?.(value))
    return value
  },
}))
vi.mock('@media/utils/image/optimize-util', () => ({
  normalizeOptimizeOptions: (o: unknown) => o,
}))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))

const { resolveMediaCandidates, fetchImageBuffer, optimize } = vi.hoisted(
  () => ({
    resolveMediaCandidates: vi.fn(),
    fetchImageBuffer: vi.fn(),
    optimize: vi.fn(),
  })
)

vi.mock('@media/services/resolve-media', () => ({ resolveMediaCandidates }))
vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer,
}))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: optimize,
}))

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: 'sig', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))
import { optimizeMedia } from '@media/services/optimize-media'

const path: SemanticMediaPath = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.LARGE,
  mediaId: 1,
}

beforeEach(() => {
  vi.resetAllMocks()
})

const upstreamError = (status: number) =>
  new InfraError('EXTERNAL_API_ERROR', 'Failed to fetch media', {
    status,
    url: 'https://cdn/x.jpg',
  })

describe('optimizeMedia', () => {
  it('flags and caches a stand-in when the slot has no artwork', async () => {
    resolveMediaCandidates.mockImplementation(async ({ mediaType }) => [
      {
        src:
          mediaType === 'background'
            ? 'https://cdn/bg.jpg'
            : '/placeholders/anime-poster.svg',
      },
    ])
    fetchImageBuffer.mockResolvedValue(Buffer.from('x'))
    optimize.mockResolvedValue({ buffer: Buffer.from('y'), mimeType: 'a' })

    const result = await optimizeMedia(path)

    expect(result.isFallback).toBe(true)
    expect(result.isPlaceholder).toBeUndefined()
    expect(fetchImageBuffer).toHaveBeenCalledWith('https://cdn/bg.jpg')
    expect(shouldCacheSpy).toHaveBeenCalledWith(true)
  })

  it('throws a DomainError (400) for a null path', async () => {
    await expect(optimizeMedia(null)).rejects.toMatchObject({
      code: 'INVALID_IMAGE_PATH',
    })
    await expect(optimizeMedia(null)).rejects.toBeInstanceOf(DomainError)
  })

  it('resolves, fetches, and optimizes for a real asset (cacheable)', async () => {
    resolveMediaCandidates.mockResolvedValue([{ src: 'https://cdn/real.jpg' }])
    fetchImageBuffer.mockResolvedValue(Buffer.from('bytes'))
    optimize.mockReturnValue({
      buffer: Buffer.from('opt'),
      mimeType: 'image/webp',
    })

    const result = await optimizeMedia(path)

    expect(resolveMediaCandidates).toHaveBeenCalled()
    expect(fetchImageBuffer).toHaveBeenCalledWith('https://cdn/real.jpg')
    expect(result).toEqual({
      buffer: Buffer.from('opt'),
      mimeType: 'image/webp',
    })
    expect(shouldCacheSpy).toHaveBeenCalledWith(true)
    expect(result.isPlaceholder).toBeUndefined()
  })

  it('does not cache when the resolved asset is the placeholder', async () => {
    resolveMediaCandidates.mockResolvedValue([
      { src: 'http://localhost/placeholder.webp' },
    ])
    fetchImageBuffer.mockResolvedValue(Buffer.from('bytes'))
    optimize.mockReturnValue({
      buffer: Buffer.from('opt'),
      mimeType: 'image/webp',
    })

    const result = await optimizeMedia(path)

    expect(shouldCacheSpy).toHaveBeenCalledWith(false)
    expect(result.isPlaceholder).toBe(true)
  })

  it.each([403, 404, 410])(
    'skips an upstream that answers %i and serves the next candidate',
    async (status) => {
      resolveMediaCandidates.mockResolvedValue([
        { src: 'https://cdn/gone.jpg' },
        { src: 'https://cdn/alive.jpg' },
      ])
      fetchImageBuffer
        .mockRejectedValueOnce(upstreamError(status))
        .mockResolvedValueOnce(Buffer.from('bytes'))
      optimize.mockReturnValue({ buffer: Buffer.from('opt'), mimeType: 'x' })

      const result = await optimizeMedia(path)

      expect(fetchImageBuffer).toHaveBeenLastCalledWith('https://cdn/alive.jpg')
      expect(shouldCacheSpy).toHaveBeenCalledWith(true)
      expect(result.isPlaceholder).toBeUndefined()
    }
  )

  it('serves the placeholder, uncached, when every upstream is gone', async () => {
    resolveMediaCandidates
      .mockResolvedValue([{ src: '/placeholders/anime-banner.svg' }])
      .mockResolvedValueOnce([{ src: 'https://cdn/gone.jpg' }])
    fetchImageBuffer
      .mockRejectedValueOnce(upstreamError(410))
      .mockResolvedValueOnce(Buffer.from('placeholder'))
    optimize.mockReturnValue({ buffer: Buffer.from('opt'), mimeType: 'x' })

    const result = await optimizeMedia(path)

    expect(fetchImageBuffer).toHaveBeenLastCalledWith(
      'http://localhost/placeholder.webp'
    )
    expect(shouldCacheSpy).toHaveBeenCalledWith(false)
    expect(result.isPlaceholder).toBe(true)
  })

  it.each([429, 502])(
    'moves past an upstream outage (%i) to the next candidate',
    async (status) => {
      resolveMediaCandidates.mockResolvedValue([
        { src: 'https://cdn/down.jpg' },
        { src: 'https://cdn/alive.jpg' },
      ])
      fetchImageBuffer
        .mockRejectedValueOnce(upstreamError(status))
        .mockResolvedValueOnce(Buffer.from('bytes'))
      optimize.mockReturnValue({ buffer: Buffer.from('opt'), mimeType: 'x' })

      const result = await optimizeMedia(path)

      expect(fetchImageBuffer).toHaveBeenLastCalledWith('https://cdn/alive.jpg')
      expect(result.isPlaceholder).toBeUndefined()
    }
  )

  it('fails on an outage when no candidate loads, caching nothing', async () => {
    resolveMediaCandidates.mockResolvedValue([
      { src: 'https://cdn/down.jpg' },
      { src: 'https://cdn/gone.jpg' },
    ])
    fetchImageBuffer
      .mockRejectedValueOnce(upstreamError(502))
      .mockRejectedValueOnce(upstreamError(404))

    await expect(optimizeMedia(path)).rejects.toMatchObject({
      code: 'EXTERNAL_API_ERROR',
    })
    expect(fetchImageBuffer).toHaveBeenCalledTimes(2)
  })
})
