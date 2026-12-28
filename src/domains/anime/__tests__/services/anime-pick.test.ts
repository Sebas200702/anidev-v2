import { beforeEach, describe, expect, it, vi } from 'vitest'

const getShelf = vi.fn()
const getAnimeDetails = vi.fn()
vi.mock('@anime/services/anime-shelf', () => ({
  animeShelfService: { getShelf },
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails },
}))

const { animePickService } = await import('@anime/services/anime-pick')

const pool = [1, 2, 3, 4, 5, 6].map((malId) => ({ malId }))

beforeEach(() => {
  getShelf.mockResolvedValue({ items: pool })
  getAnimeDetails.mockImplementation(async (malId: number) => ({
    value: { malId, genres: ['a', 'b', 'c', 'd', 'e'], synopsis: 's' },
  }))
})

describe('animePickService.getHand', () => {
  it('deals three anime the screen does not show', async () => {
    const { items, facts } = await animePickService.getHand([1, 2, 3])

    expect(items.map(({ malId }) => malId).toSorted()).toEqual([4, 5, 6])
    expect(facts).toHaveLength(3)
    expect(facts[0].genres).toHaveLength(4)
  })

  it('repeats when the theme has too few others', async () => {
    const { items } = await animePickService.getHand([1, 2, 3, 4])

    expect(items).toHaveLength(3)
  })

  it('keeps a card whose details fail', async () => {
    getAnimeDetails.mockRejectedValue(new Error('down'))

    const { items, facts } = await animePickService.getHand()

    expect(items).toHaveLength(3)
    expect(facts).toEqual([])
  })
})
