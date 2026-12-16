/**
 * Anime showcase loaders: requested record first, else the first available.
 *
 * @module domains/anime/__tests__/services/showcase-loaders
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ getAnimeList: vi.fn(), getCarousel: vi.fn() }))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList: m.getAnimeList },
}))
vi.mock('@anime/services/anime-carousel', () => ({
  animeCarouselService: { getCarousel: m.getCarousel },
}))

const { loadCard, loadCarousel } = await import('@anime/showcase/loaders')

beforeEach(() => vi.resetAllMocks())

describe('loadCard', () => {
  const cards = [{ malId: 1 }, { malId: 2 }]
  beforeEach(() => m.getAnimeList.mockResolvedValue({ value: { list: cards } }))

  it('returns the requested anime', async () => {
    await expect(loadCard({ recordId: 2 } as never)).resolves.toEqual({
      anime: { malId: 2 },
    })
  })

  it('falls back to the first anime for an unknown or missing id', async () => {
    await expect(loadCard({ recordId: 99 } as never)).resolves.toEqual({
      anime: { malId: 1 },
    })
    await expect(loadCard({} as never)).resolves.toEqual({
      anime: { malId: 1 },
    })
  })

  it('has nothing when the catalog is empty', async () => {
    m.getAnimeList.mockResolvedValue({ value: { list: [] } })
    await expect(loadCard({} as never)).resolves.toBeUndefined()
  })
})

describe('loadCarousel', () => {
  it('highlights the requested item, else the first', async () => {
    const items = [{ malId: 1 }, { malId: 2 }]
    m.getCarousel.mockResolvedValue({ theme: 'night', items })
    expect(await loadCarousel({ recordId: 2 } as never)).toEqual({
      items,
      theme: 'night',
      item: { malId: 2 },
    })
    expect((await loadCarousel({ recordId: 9 } as never))?.item).toBe(items[0])
    expect((await loadCarousel({} as never))?.item).toBe(items[0])
  })

  it('has nothing without items', async () => {
    m.getCarousel.mockResolvedValue({ theme: 'night', items: [] })
    await expect(loadCarousel({} as never)).resolves.toBeUndefined()
  })
})
