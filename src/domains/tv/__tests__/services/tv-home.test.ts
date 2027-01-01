/** Specs of the TV home loader. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getCarousel, getAnimeList, warn } = vi.hoisted(() => ({
  getCarousel: vi.fn(),
  getAnimeList: vi.fn(),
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

const { tvHomeService } = await import('@tv/services/tv-home')
const season = { name: 'Winter', year: 2027 }

beforeEach(() => {
  getCarousel.mockResolvedValue({ items: [{ malId: 1 }, { malId: 2 }] })
  getAnimeList.mockResolvedValue({ value: { list: [{ malId: 3 }], total: 1 } })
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
    expect(home.rails).toHaveLength(6)
  })
})
