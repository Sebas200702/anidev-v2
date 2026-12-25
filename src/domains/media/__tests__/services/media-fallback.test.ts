/**
 * Stand-in artwork of a media slot with none of its own.
 *
 * @module domains/media/__tests__/services/media-fallback
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MediaEntity,
  MediaSize,
  MediaType,
  type SemanticMediaPath,
} from '@media/types/media-types'

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
const { findAnimeId, resolveMediaCandidates } = vi.hoisted(() => ({
  findAnimeId: vi.fn(),
  resolveMediaCandidates: vi.fn(),
}))
vi.mock('@media/repositories/episode-media', () => ({
  episodeMediaRepository: { findAnimeId },
}))
vi.mock('@media/services/resolve-media', () => ({ resolveMediaCandidates }))

const { fetchFallback } = await import(
  '@media/services/optimize-media/fallback'
)

const PLACEHOLDER = '/placeholder.webp'
const thumbnail: SemanticMediaPath = {
  entityType: MediaEntity.EPISODE,
  entityId: 9,
  mediaType: 'thumbnail' as MediaType,
  mediaSize: MediaSize.DEFAULT,
}
const asset = (src: string) => ({ id: 1, mediaType: 'x', src, size: null })
const store = (found: Record<string, string>) =>
  resolveMediaCandidates.mockImplementation(async ({ mediaType }) => [
    asset(found[mediaType] ?? '/placeholders/anime-banner.svg'),
  ])
const fetchBuffer = vi.fn(async (src: string) => Buffer.from(src))
const run = (path = thumbnail) => fetchFallback(path, PLACEHOLDER, fetchBuffer)

beforeEach(() => {
  vi.clearAllMocks()
  findAnimeId.mockResolvedValue(20)
})

describe('fetchFallback', () => {
  it.each([
    [{ background: 'bg', banner: 'bn', poster: 'po' }, 'bg'],
    [{ banner: 'bn', poster: 'po' }, 'bn'],
    [{ poster: 'po' }, 'po'],
  ])(
    'tries background, banner, poster for an episode: %o',
    async (found, src) => {
      store(found)
      expect((await run())?.asset.src).toBe(src)
      expect(resolveMediaCandidates).toHaveBeenCalledWith(
        expect.objectContaining({ entityType: 'anime', entityId: 20 })
      )
    }
  )

  it('moves on when an image no longer loads', async () => {
    store({ background: 'bg', banner: 'bn' })
    fetchBuffer.mockRejectedValueOnce(new Error('gone'))
    expect((await run())?.asset.src).toBe('bn')
  })

  it('answers nothing when the anime has no artwork either', async () => {
    store({})
    expect(await run()).toBeUndefined()
    expect(fetchBuffer).not.toHaveBeenCalled()
  })

  it('answers nothing for an unknown episode', async () => {
    findAnimeId.mockResolvedValue(undefined)
    expect(await run()).toBeUndefined()
    expect(resolveMediaCandidates).not.toHaveBeenCalled()
  })

  it('has no stand-in for a logo', async () => {
    expect(
      await run({
        ...thumbnail,
        entityType: MediaEntity.ANIME,
        mediaType: MediaType.CLEARLOGO,
      })
    ).toBeUndefined()
  })

  it('never fails the request', async () => {
    findAnimeId.mockRejectedValue(new Error('db'))
    expect(await run()).toBeUndefined()
  })
})
