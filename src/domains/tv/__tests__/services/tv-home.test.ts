/** Specs of the TV home loader. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getCarousel, getAnimeList, loadPopular, warn } = vi.hoisted(() => ({
  getCarousel: vi.fn(),
  getAnimeList: vi.fn(),
  loadPopular: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))
vi.mock('@anime/services/anime-carousel', () => ({
  animeCarouselService: { getCarousel },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList },
}))
vi.mock('@tv/services/tv-search', () => ({ loadPopular }))

const { tvHomeService } = await import('@tv/services/tv-home')
const season = { name: 'Winter', year: 2027 }

beforeEach(() => {
  getCarousel.mockResolvedValue({ items: [{ malId: 1 }, { malId: 2 }] })
  getAnimeList.mockResolvedValue({ value: { list: [{ malId: 3 }], total: 1 } })
  loadPopular.mockImplementation(async (catalog: string) => [
    { href: `/tv/${catalog}/5` },
  ])
})

describe('tvHomeService.getHome', () => {
  it('starts with the season on air', async () => {
    const home = await tvHomeService.getHome({ season })
    expect(home.featured).toEqual({ malId: 1 })
    expect(home.rails[0].title).toBe('Airing this season')
    expect(getAnimeList).toHaveBeenCalledWith(
      expect.objectContaining({ season: 'winter', year: 2027 })
    )
  })

  it('offers manga and music beside anime', async () => {
    const { rails } = await tvHomeService.getHome({ season })
    const hrefOf = (title: string) =>
      rails.find((rail) => rail.title === title)?.items[0].href
    expect(hrefOf('Most popular')).toBe('/tv/anime/3')
    expect(hrefOf('Popular manga')).toBe('/tv/manga/5')
    expect(hrefOf('Popular music')).toBe('/tv/music/5')
  })

  it('leaves out empty rails', async () => {
    getAnimeList.mockResolvedValueOnce({ value: { list: [], total: 0 } })
    const home = await tvHomeService.getHome({ season })
    expect(home.rails[0].title).toBe('Most popular')
  })

  it('keeps the rest when one block fails', async () => {
    getCarousel.mockRejectedValueOnce(new Error('db'))
    getAnimeList.mockRejectedValueOnce(new Error('db'))
    const home = await tvHomeService.getHome({ season })
    expect(home.featured).toBeNull()
    expect(home.rails).toHaveLength(8)
  })
})
