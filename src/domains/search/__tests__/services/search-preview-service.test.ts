/**
 * Tests for {@link searchPreviewService}.
 *
 * @module domains/search/__tests__/services/search-preview-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/domain-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getPreviewRow } = vi.hoisted(() => ({ getPreviewRow: vi.fn() }))
vi.mock('@search/repositories/search-preview', () => ({
  searchPreviewRepository: { getPreviewRow },
}))
const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache', () => ({ cacheGet, cacheSet }))
const { withOptions } = vi.hoisted(() => ({ withOptions: vi.fn() }))
vi.mock('@search/cache/search-preview', () => ({
  searchPreviewCache: {
    key: ({ type, id }: { type: string; id: number }) =>
      `search:preview:v4:${type}:${id}`,
    with: withOptions.mockImplementation(() => ({
      wrapStale: async (_query: unknown, compute: () => Promise<unknown>) => ({
        value: await compute(),
        isStale: false,
      }),
    })),
  },
}))

const { searchPreviewService } = await import('@search/services/search-preview')

const song = { id: 9, title: 'Idol', typeCode: 'OP', animeTitle: 'Oshi no Ko' }

describe('searchPreviewService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('maps an anime row and adds its large poster', async () => {
    getPreviewRow.mockResolvedValue({
      synopsis: 'Elf mage.',
      genres: ['Drama'],
      titleJapanese: '葬送のフリーレン',
      duration: '25 min per ep',
      airedFrom: '2023-09-29',
      airedTo: '2024-03-22',
      broadcastDay: null,
      source: 'Manga',
      rating: 'PG-13',
      scoredBy: 951697,
    })

    const { value } = await searchPreviewService.getPreview({
      type: 'anime',
      id: 52991,
    })

    expect(getPreviewRow).toHaveBeenCalledWith('anime', 52991)
    expect(value).toMatchObject({
      type: 'anime',
      imageUrl: '/media/anime/52991/poster/large?source=myanimelist&r=2',
      genres: ['Drama'],
      scoredBy: 951697,
    })
    expect(withOptions).toHaveBeenCalledWith({
      shouldCache: expect.any(Function),
      schema: expect.anything(),
    })
    const { shouldCache } = withOptions.mock.calls[0][0]
    expect(shouldCache(null)).toBe(false)
    expect(shouldCache(value)).toBe(true)
  })

  it('adds cover and audio URLs to the songs of a music preview', async () => {
    getPreviewRow.mockResolvedValue({
      typeCode: 'OP',
      anime: { malId: 52991, title: 'Sousou no Frieren' },
      sequence: null,
      episodes: null,
      streams: [],
      artist: { id: 5088, name: 'YOASOBI' },
      moreByArtist: [song],
    })

    const { value } = await searchPreviewService.getPreview({
      type: 'music',
      id: 12476,
    })

    expect(value).toMatchObject({
      type: 'music',
      imageUrl: '/media/music/12476/cover?w=320&r=2',
      moreByArtist: [
        {
          ...song,
          coverUrl: '/media/music/9/cover?w=160&r=2',
          audioUrl: '/media/music/9/audio',
        },
      ],
    })
  })

  it('gives works, characters and artists their images', async () => {
    getPreviewRow.mockResolvedValueOnce({
      voiceCast: [],
      appearances: [{ malId: 52991, title: 'Frieren' }],
    })
    getPreviewRow.mockResolvedValueOnce({
      malId: null,
      opCount: 1,
      edCount: 0,
      topSongs: [],
    })

    const character = await searchPreviewService.getPreview({
      type: 'characters',
      id: 184947,
    })
    const artist = await searchPreviewService.getPreview({
      type: 'artists',
      id: 5088,
    })

    expect(character.value).toMatchObject({
      imageUrl: '/media/character/184947/poster/large?r=2',
      appearances: [
        {
          malId: 52991,
          imageUrl: '/media/anime/52991/poster/small?source=myanimelist&r=2',
        },
      ],
    })
    expect(artist.value).toMatchObject({ type: 'artists', imageUrl: null })
  })

  it('throws a not-found DomainError when there is no row', async () => {
    getPreviewRow.mockResolvedValue(undefined)

    await expect(
      searchPreviewService.getPreview({ type: 'staff', id: 1 })
    ).rejects.toMatchObject({ code: 'PERSON_NOT_FOUND' })
    await expect(
      searchPreviewService.getPreview({ type: 'magazines', id: 1 })
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('negative-caches a missing record for a short while', async () => {
    getPreviewRow.mockResolvedValue(undefined)

    await expect(
      searchPreviewService.getPreview({ type: 'staff', id: 1 })
    ).rejects.toMatchObject({ code: 'PERSON_NOT_FOUND' })

    expect(cacheSet).toHaveBeenCalledWith(
      'search:preview:v4:staff:1:miss',
      true,
      { ttlSeconds: 300 }
    )
  })

  it('skips the database while a miss marker is cached', async () => {
    cacheGet.mockResolvedValueOnce(true)

    await expect(
      searchPreviewService.getPreview({ type: 'staff', id: 1 })
    ).rejects.toMatchObject({ code: 'PERSON_NOT_FOUND' })

    expect(getPreviewRow).not.toHaveBeenCalled()
  })
})
