/**
 * Unit tests for {@link mapSearchPreview} (media URLs per catalog) and the
 * cache wiring of {@link searchPreviewService}.
 *
 * @module domains/search/__tests__/services/search-preview-mapper
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getPreviewRow, cacheGet, cacheSet } = vi.hoisted(() => ({
  getPreviewRow: vi.fn(),
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@search/repositories/search-preview', () => ({
  searchPreviewRepository: { getPreviewRow },
}))
vi.mock('@lib/cache', () => ({ cacheGet, cacheSet }))
vi.mock('@search/cache/search-preview', () => ({
  searchPreviewCache: {
    key: ({ type, id }: { type: string; id: number }) =>
      `search:preview:v4:${type}:${id}`,
    with: (options: { shouldCache: (value: unknown) => boolean }) => ({
      wrapStale: async (
        query: { type: string; id: number },
        compute: () => Promise<unknown>
      ) => {
        const key = `search:preview:v4:${query.type}:${query.id}`
        await cacheGet(key)
        await cacheGet(`${key}:stale`)
        const value = await compute()
        if (options.shouldCache(value)) {
          await cacheSet(key, value)
          await cacheSet(`${key}:stale`, value)
        }
        return { value, isStale: false }
      },
    }),
  },
}))

const { mapSearchPreview } = await import('@search/mappers/search-preview')
const { searchPreviewService } = await import('@search/services/search-preview')

const work = { malId: 7, title: 'W' }
const song = { id: 9, title: 'Idol' }

describe('mapSearchPreview', () => {
  it('manga: maps the adaptation, null without one', () => {
    const row = { synopsis: null, adaptation: work } as never
    expect(mapSearchPreview('manga', 2, row)).toMatchObject({
      type: 'manga',
      imageUrl: expect.stringContaining('/manga/2/'),
      adaptation: { malId: 7, imageUrl: expect.stringContaining('/anime/7/') },
    })
    const bare = { adaptation: null } as never
    expect(mapSearchPreview('manga', 2, bare)).toMatchObject({
      adaptation: null,
    })
  })

  it('music and artists: song media, artist portrait only with a MAL id', () => {
    const music = mapSearchPreview('music', 9, {
      moreByArtist: [song],
    } as never)
    expect(music).toMatchObject({ type: 'music' })
    expect(JSON.stringify(music)).toContain('/music/9/')

    const artist = {
      topSongs: [song],
      artistName: 'Nana Mizuki',
      staff: {
        name: 'Mizuki, Nana',
        givenName: null,
        familyName: null,
        aliases: [],
      },
    }
    expect(
      mapSearchPreview('artists', 1, { ...artist, malId: 5 } as never)
    ).toMatchObject({ imageUrl: expect.stringContaining('/staff/5/') })
    expect(
      mapSearchPreview('artists', 1, { ...artist, malId: null } as never)
    ).toMatchObject({ imageUrl: null })
    expect(
      mapSearchPreview('artists', 1, {
        ...artist,
        artistName: 'Sara (CV: X)',
        malId: 5,
      } as never)
    ).toMatchObject({ imageUrl: null })
    const own = mapSearchPreview('artists', 1, {
      ...artist,
      malId: 5,
      media: [
        {
          id: 3,
          mediaType: 'poster',
          src: 'https://upload.wikimedia.org/a.jpg',
          size: 'large',
        },
      ],
    } as never)
    expect(own).toMatchObject({
      imageUrl: expect.stringContaining('/artist/1'),
    })
    expect(own).not.toHaveProperty('media')
  })

  it('people and companies: portraits, posters and covers', () => {
    expect(
      mapSearchPreview('characters', 3, { appearances: [work] } as never)
    ).toMatchObject({ imageUrl: expect.stringContaining('/character/3/') })
    const staff = mapSearchPreview('staff', 4, {
      knownFor: [{ characterId: 8, character: 'X' }],
    } as never)
    expect(JSON.stringify(staff)).toContain('/character/8/')
    expect(
      mapSearchPreview('studios', 5, { notableWorks: [work] } as never)
    ).toMatchObject({ notableWorks: [{ malId: 7 }] })
    const magazine = mapSearchPreview('magazines', 6, {
      topManga: [work],
    } as never)
    expect(JSON.stringify(magazine)).toContain('/manga/7/')
  })
})

describe('searchPreviewService cache wiring', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads both cache keys and stores a computed preview', async () => {
    getPreviewRow.mockResolvedValue({ topManga: [] })

    await searchPreviewService.getPreview({ type: 'magazines', id: 11 })

    expect(cacheGet).toHaveBeenCalledTimes(3) // key, miss marker, stale key
    expect(cacheSet).toHaveBeenCalledTimes(2)
    expect(cacheSet.mock.calls[1]?.[0]).toMatch(/magazines:11:stale$/)
  })

  it('never stores a missing record as a preview (only the miss marker)', async () => {
    getPreviewRow.mockResolvedValue(undefined)

    await expect(
      searchPreviewService.getPreview({ type: 'staff', id: 1 })
    ).rejects.toThrow('Preview not found')
    expect(cacheSet).toHaveBeenCalledTimes(1)
    expect(cacheSet.mock.calls[0]?.[0]).toMatch(/staff:1:miss$/)
  })
})
