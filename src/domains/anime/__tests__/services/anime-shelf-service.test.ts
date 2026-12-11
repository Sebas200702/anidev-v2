/**
 * Unit tests for the anime home shelf service.
 *
 * @module domains/anime/__tests__/services/anime-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getAnimeList = vi.fn()

vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeList },
}))

const { animeShelfService } = await import('@anime/services/anime-shelf')

const cards = (count: number) =>
  Array.from({ length: count }, (_, malId) => ({ malId }))

describe('animeShelfService.getShelf', () => {
  it('draws a genre over the anime list, most popular first', async () => {
    getAnimeList.mockResolvedValue({ value: { list: cards(24), total: 24 } })

    const shelf = await animeShelfService.getShelf(() => 0)

    expect(getAnimeList).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'popularity', genre: 'Action' })
    )
    expect(shelf).toMatchObject({
      group: 'shelf',
      kind: 'anime',
      title: 'Popular Action anime',
      viewAllHref: '/search/anime/genre-action/sort-popularity',
    })
    expect(shelf.items).toHaveLength(12)
  })
})
