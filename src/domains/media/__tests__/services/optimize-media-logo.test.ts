/**
 * Tests for the title-logo and placeholder branches of {@link optimizeMedia}.
 *
 * @module domains/media/__tests__/services/optimize-media-logo
 * @remarks
 * The preferred title logo goes through the readable-logo pick and the
 * preferred background through the largest-variant pick; any other index or
 * type keeps the plain first-available fetch. Entity placeholders
 * (`/placeholders/*.svg`) are served but never cached.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MediaEntity,
  MediaSize,
  MediaType,
  type SemanticMediaPath,
} from '@media/types'

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: '', tags: [] }),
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

const {
  shouldCacheSpy,
  resolveMediaCandidates,
  fetchImageBuffer,
  readable,
  onLight,
  largest,
} = vi.hoisted(() => ({
  shouldCacheSpy: vi.fn(),
  resolveMediaCandidates: vi.fn(),
  fetchImageBuffer: vi.fn(),
  readable: vi.fn(),
  onLight: vi.fn(),
  largest: vi.fn(),
}))

vi.mock('@lib/cache', () => ({
  withCache: async (opts: {
    compute: () => Promise<unknown>
    shouldCache?: (value: unknown) => boolean
  }) => {
    const value = await opts.compute()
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
vi.mock('@media/services/resolve-media', () => ({ resolveMediaCandidates }))
vi.mock('@media/services/fetch-image-buffer', () => ({ fetchImageBuffer }))
vi.mock('@media/services/readable-logo', () => ({
  fetchReadableLogoCached: readable,
  fetchLogoOnLightCached: onLight,
}))
vi.mock('@media/services/largest-backdrop', () => ({
  fetchLargestBackdropCached: largest,
}))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: () => ({
    buffer: Buffer.from('opt'),
    mimeType: 'x',
  }),
}))

const { optimizeMedia } = await import('@media/services/optimize-media')

const logoPath = (mediaId?: number): SemanticMediaPath => ({
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.CLEARLOGO,
  mediaSize: MediaSize.DEFAULT,
  mediaId,
})

beforeEach(() => {
  vi.resetAllMocks()
  fetchImageBuffer.mockResolvedValue(Buffer.from('bytes'))
})

describe('optimizeMedia title logo', () => {
  it.each([undefined, 1])(
    'picks the readable logo for the preferred one (mediaId %s)',
    async (mediaId) => {
      const light = { src: 'https://cdn/light.png' }
      resolveMediaCandidates.mockResolvedValue([
        { src: 'https://cdn/dark.png' },
      ])
      readable.mockResolvedValue({ asset: light, buffer: Buffer.from('l') })

      const result = await optimizeMedia(logoPath(mediaId))

      expect(readable).toHaveBeenCalledOnce()
      expect(readable.mock.calls[0][0]).toBe(
        'media:logo-pick:readable1:anime:1:'
      )
      expect(shouldCacheSpy).toHaveBeenCalledWith(true)
      expect(result.isPlaceholder).toBeUndefined()
    }
  )

  it('picks and remembers another logo for a light surface', async () => {
    const asset = { src: 'https://cdn/dark.png' }
    resolveMediaCandidates.mockResolvedValue([asset])
    onLight.mockResolvedValue({ asset, buffer: Buffer.from('d') })

    await optimizeMedia(logoPath(), { surface: 'light' })

    expect(readable).not.toHaveBeenCalled()
    expect(onLight.mock.calls[0][0]).toBe(
      'media:logo-pick:readable1:anime:1::on-light'
    )
  })

  it('fetches an explicit logo index as-is', async () => {
    resolveMediaCandidates.mockResolvedValue([{ src: 'https://cdn/2.png' }])

    await optimizeMedia(logoPath(2))

    expect(readable).not.toHaveBeenCalled()
    expect(fetchImageBuffer).toHaveBeenCalledWith('https://cdn/2.png')
  })
})

describe('optimizeMedia background', () => {
  it('picks the largest variant for the preferred background', async () => {
    const asset = { src: 'https://cdn/large.jpg' }
    resolveMediaCandidates.mockResolvedValue([asset])
    largest.mockResolvedValue({ asset, buffer: Buffer.from('b') })

    await optimizeMedia({ ...logoPath(), mediaType: MediaType.BACKGROUND })

    expect(largest.mock.calls[0][0]).toBe(
      'media:backdrop-pick:largest1:anime:1:'
    )
    expect(readable).not.toHaveBeenCalled()
  })
})

describe('optimizeMedia entity placeholder', () => {
  it('serves a /placeholders asset without caching it', async () => {
    resolveMediaCandidates.mockResolvedValue([
      { src: '/placeholders/anime-logo.svg' },
    ])

    const result = await optimizeMedia(logoPath(2))

    expect(shouldCacheSpy).toHaveBeenCalledWith(false)
    expect(result.isPlaceholder).toBe(true)
  })
})
