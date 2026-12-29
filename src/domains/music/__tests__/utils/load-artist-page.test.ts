/**
 * Artist page loader: tab-dependent requests, isolated section failures.
 *
 * @module domains/music/__tests__/utils/load-artist-page
 */
import { hasLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import type { ArtistDetail } from '@music/types'
import {
  ARTIST_OVERVIEW_LIMITS,
  ARTIST_PAGE_SIZES,
} from '@music/utils/artist-page-tab'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  getSongs: vi.fn(),
  getAnime: vi.fn(),
  getVoices: vi.fn(),
  getGallery: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@music/services/artist-detail', () => ({
  artistDetailService: { getSongs: m.getSongs, getAnime: m.getAnime },
}))
vi.mock('@music/services/artist-media', () => ({
  artistMediaService: { getGallery: m.getGallery },
}))
vi.mock('@people/services/person', () => ({
  personService: { getVoices: m.getVoices },
}))
vi.mock('@search/mappers/search-result-row', () => ({
  mapSearchResultRows: ({ list }: { list: unknown[] }) =>
    list.map((item) => ({ row: item })),
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: m.warn } }))

const { loadArtistPage } = await import('@music/utils/load-artist-page')

const artist = { id: 4, malId: 99 } as ArtistDetail
const page = (list: unknown[], total = list.length) => ({
  value: { list, total },
  isStale: false,
})

beforeEach(() => {
  vi.resetAllMocks()
  m.getSongs.mockResolvedValue(page(['s1', 's2'], 10))
  m.getAnime.mockResolvedValue(page(['a1'], 3))
  m.getVoices.mockResolvedValue(page(['v1'], 1))
  m.getGallery.mockResolvedValue({ value: ['m1'], isStale: false })
})

describe('loadArtistPage', () => {
  it('loads the images on every tab, for the nav', async () => {
    const sections = await loadArtistPage(artist, 'media', 1)

    expect(m.getGallery).toHaveBeenCalledWith(4)
    expect(sections.media).toEqual(['m1'])
    expect(sections.songs).toBeNull()
    expect(sections.anime).toBeNull()

    m.getGallery.mockRejectedValue(new Error('down'))
    expect((await loadArtistPage(artist, 'songs', 1)).media).toBeNull()
  })

  it('overview loads the three sections with the overview limits', async () => {
    const sections = await loadArtistPage(artist, 'overview', 1)

    expect(m.getSongs).toHaveBeenCalledWith(4, {
      page: 1,
      limit: ARTIST_OVERVIEW_LIMITS.songs,
    })
    expect(m.getAnime).toHaveBeenCalledWith(4, {
      page: 1,
      limit: ARTIST_OVERVIEW_LIMITS.anime,
    })
    expect(m.getVoices).toHaveBeenCalledWith(99, {
      page: 1,
      limit: ARTIST_OVERVIEW_LIMITS.voices,
    })
    expect(sections).toEqual({
      songs: { items: [{ row: 's1' }, { row: 's2' }], total: 10 },
      anime: { items: ['a1'], total: 3 },
      voices: { items: ['v1'], total: 1 },
      media: ['m1'],
    })
  })

  it('the songs tab pages songs and skips the anime list', async () => {
    const sections = await loadArtistPage(artist, 'songs', 3)

    expect(m.getSongs).toHaveBeenCalledWith(4, {
      page: 3,
      limit: ARTIST_PAGE_SIZES.songs,
    })
    expect(m.getAnime).not.toHaveBeenCalled()
    expect(sections.anime).toBeNull()
    // Only the nav count is rendered: one row is enough for the total.
    expect(m.getVoices).toHaveBeenCalledWith(99, { page: 1, limit: 1 })
  })

  it('the anime tab pages anime and skips songs', async () => {
    const sections = await loadArtistPage(artist, 'anime', 2)

    expect(m.getAnime).toHaveBeenCalledWith(4, {
      page: 2,
      limit: ARTIST_PAGE_SIZES.anime,
    })
    expect(m.getSongs).not.toHaveBeenCalled()
    expect(sections.songs).toBeNull()
  })

  it('skips voices for an artist without a MAL id', async () => {
    const sections = await loadArtistPage(
      { ...artist, malId: null } as ArtistDetail,
      'voices',
      1
    )
    expect(m.getVoices).not.toHaveBeenCalled()
    expect(sections.voices).toBeNull()
  })

  it('a failing section becomes null and is logged, the rest survive', async () => {
    m.getAnime.mockRejectedValue(new Error('db'))

    const sections = await loadArtistPage(artist, 'overview', 1)

    expect(sections.anime).toBeNull()
    expect(sections.songs?.total).toBe(10)
    expect(sections.voices?.total).toBe(1)
    expect(m.warn).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'anime' }),
      'artist section unavailable'
    )
  })
})

describe('load failure mark', () => {
  const failed = () =>
    runWithRequestTiming(async () => {
      await loadArtistPage(artist, 'overview', 1)
      return hasLoadFailure()
    })

  it('is set only when a source fails', async () => {
    await expect(failed()).resolves.toBe(false)
    m.getGallery.mockRejectedValue(new Error('db'))
    await expect(failed()).resolves.toBe(true)
  })
})
