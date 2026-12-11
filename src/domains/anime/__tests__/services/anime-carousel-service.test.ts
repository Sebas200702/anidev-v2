/**
 * Tests for {@link animeCarouselService.getCarousel}.
 *
 * @module domains/anime/__tests__/services/anime-carousel-service
 * @remarks
 * `withCache` is mocked to run through; the cache, eligibility repository,
 * batched fan-outs, and mapper are mocked. Proves that each call draws a
 * theme (genre ± years), caches the pool per theme, relaxes a thin theme,
 * and samples the slides outside the cache so every reload differs.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () => ({
  withCache: async (opts: {
    key: string
    getCache: () => Promise<unknown>
    setCache: (k: string, v: unknown) => Promise<unknown>
    compute: () => Promise<unknown>
  }) => {
    const cached = await opts.getCache()
    if (cached !== null) return cached
    const value = await opts.compute()
    await opts.setCache(opts.key, value)
    return value
  },
}))

const { cacheGet, cacheSet, cacheKey } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  cacheKey: vi.fn(),
}))
vi.mock('@anime/cache/anime-carousel', () => ({
  animeCarouselCache: { key: cacheKey, get: cacheGet, set: cacheSet },
}))

const { getPopularWithMedia, getGenresByAnimeIds } = vi.hoisted(() => ({
  getPopularWithMedia: vi.fn(),
  getGenresByAnimeIds: vi.fn(),
}))
vi.mock('@anime/repositories/anime-carousel', () => ({
  animeCarouselRepository: { getPopularWithMedia },
}))
vi.mock('@anime/repositories/anime-taxonomy', () => ({
  animeTaxonomyRepository: { getGenresByAnimeIds },
}))

const { getAnimeMediaByIds } = vi.hoisted(() => ({
  getAnimeMediaByIds: vi.fn(),
}))
vi.mock('@media/services/get-anime-media', () => ({ getAnimeMediaByIds }))

const { mapCarouselItem } = vi.hoisted(() => ({ mapCarouselItem: vi.fn() }))
vi.mock('@anime/mappers/anime-carousel', () => ({ mapCarouselItem }))

import {
  CAROUSEL_CANDIDATE_POOL,
  CAROUSEL_GENRE_POOL,
  CAROUSEL_SLIDE_LIMIT,
} from '@anime/constants'
import { animeCarouselService } from '@anime/services/anime-carousel'

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    malId: index + 1,
    title: `T${index + 1}`,
  }))

/** Genre index 0, no year window (coin 0.99 > chance), then sampling. */
const noYears = () => {
  const values = [0, 0.99]
  let index = 0
  return () => values[index++] ?? 0.5
}

beforeEach(() => {
  vi.clearAllMocks()
  cacheKey.mockReturnValue('anime:carousel:pool')
  cacheGet.mockResolvedValue(null)
  getAnimeMediaByIds.mockResolvedValue({})
  getGenresByAnimeIds.mockResolvedValue([])
  mapCarouselItem.mockImplementation(({ anime }) => anime)
})

describe('animeCarouselService.getCarousel', () => {
  it('short-circuits fan-outs when nothing is eligible', async () => {
    getPopularWithMedia.mockResolvedValue([])

    const { items } = await animeCarouselService.getCarousel(noYears())

    expect(items).toEqual([])
    expect(getAnimeMediaByIds).not.toHaveBeenCalled()
    expect(getGenresByAnimeIds).not.toHaveBeenCalled()
  })

  it('queries the drawn genre and caches the pool under it', async () => {
    getPopularWithMedia.mockResolvedValue(rows(10))

    await animeCarouselService.getCarousel(noYears())

    const criteria = { genreId: CAROUSEL_GENRE_POOL[0].id }
    expect(getPopularWithMedia).toHaveBeenCalledWith(
      CAROUSEL_CANDIDATE_POOL,
      criteria
    )
    expect(cacheKey).toHaveBeenCalledWith(criteria)
    expect(cacheSet).toHaveBeenCalledWith(criteria, {
      criteria,
      items: rows(10),
    })
  })

  it('relaxes a thin theme and reports the relaxed theme', async () => {
    getPopularWithMedia
      .mockResolvedValueOnce(rows(2))
      .mockResolvedValueOnce(rows(10))

    const { theme } = await animeCarouselService.getCarousel(noYears())

    expect(getPopularWithMedia).toHaveBeenNthCalledWith(
      2,
      CAROUSEL_CANDIDATE_POOL,
      {}
    )
    expect(theme).toEqual({})
  })

  it('reports the drawn genre as the theme', async () => {
    getPopularWithMedia.mockResolvedValue(rows(10))

    const { theme } = await animeCarouselService.getCarousel(noYears())

    expect(theme).toEqual({ genre: CAROUSEL_GENRE_POOL[0].name })
  })

  it('samples the slide limit from the pool', async () => {
    getPopularWithMedia.mockResolvedValue(rows(10))

    const { items } = await animeCarouselService.getCarousel(noYears())

    expect(items).toHaveLength(CAROUSEL_SLIDE_LIMIT)
    expect(new Set(items).size).toBe(CAROUSEL_SLIDE_LIMIT)
  })

  it('groups the batched fan-outs per anime', async () => {
    getPopularWithMedia.mockResolvedValue(rows(2))
    getAnimeMediaByIds.mockResolvedValue({
      1: [{ id: 10, mediaType: 'banner', src: 'b', size: null }],
    })
    getGenresByAnimeIds.mockResolvedValue([
      { malId: 20, name: 'Action', animeId: 2 },
      { malId: 10, name: 'Drama', animeId: 1 },
    ])

    await animeCarouselService.getCarousel(noYears())

    expect(getAnimeMediaByIds).toHaveBeenCalledTimes(1)
    expect(mapCarouselItem).toHaveBeenCalledWith({
      anime: rows(2)[0],
      media: [{ id: 10, mediaType: 'banner', src: 'b', size: null }],
      genres: [{ malId: 10, name: 'Drama' }],
    })
    expect(mapCarouselItem).toHaveBeenCalledWith({
      anime: rows(2)[1],
      media: [],
      genres: [{ malId: 20, name: 'Action' }],
    })
  })

  it('samples cache hits without touching the database', async () => {
    cacheGet.mockResolvedValue({ criteria: { genreId: 22 }, items: rows(10) })

    const { theme, items } = await animeCarouselService.getCarousel(noYears())

    expect(items).toHaveLength(CAROUSEL_SLIDE_LIMIT)
    expect(theme).toEqual({ genre: 'Romance' })
    expect(getPopularWithMedia).not.toHaveBeenCalled()
  })
})
