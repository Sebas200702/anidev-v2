/**
 * Unit tests for the anime home shelf service.
 *
 * @module domains/anime/__tests__/services/anime-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getAnimeListItems = vi.fn()

vi.mock('@anime/services/anime-list', () => ({
  animeListService: { getAnimeListItems },
}))

const { animeShelfService } = await import('@anime/services/anime-shelf')

const cards = (count: number) =>
  Array.from({ length: count }, (_, malId) => ({ malId }))

const sequence =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0

describe('animeShelfService.getShelf', () => {
  it('draws a genre over the anime list, most popular first', async () => {
    getAnimeListItems.mockResolvedValue({ value: cards(24) })

    const shelf = await animeShelfService.getShelf(() => 0)

    expect(getAnimeListItems).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'popularity', genre: 'Action' })
    )
    expect(shelf).toMatchObject({
      group: 'shelf',
      kind: 'anime',
      title: 'Popular Action anime',
      viewAllHref:
        '/search/anime/genre-action/from-2000/to-2012/sort-popularity',
    })
    expect(shelf.items).toHaveLength(12)
  })

  it('keeps a bounded era in the View all link', async () => {
    getAnimeListItems.mockResolvedValue({ value: cards(24) })

    const shelf = await animeShelfService.getShelf(sequence(0, 0.1, 0, 0.4))

    expect(shelf).toMatchObject({
      detail: '2013–2019',
      viewAllHref:
        '/search/anime/genre-action/from-2013/to-2019/sort-popularity',
    })
  })
})
