/**
 * Unit tests for the manga home shelf service.
 *
 * @module domains/manga/__tests__/services/manga-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getMangaListItems = vi.fn()

vi.mock('@manga/services/manga-list/service', () => ({
  mangaListService: { getMangaListItems },
}))

const { mangaShelfService } = await import('@manga/services/manga-shelf')

const sequence =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0

describe('mangaShelfService.getShelf', () => {
  it('draws a genre over the manga list, most popular first', async () => {
    const list = Array.from({ length: 24 }, (_, malId) => ({ malId }))
    getMangaListItems.mockResolvedValue({ value: list })

    const shelf = await mangaShelfService.getShelf(() => 0.99)

    expect(getMangaListItems).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'popularity', genre: 'Suspense' })
    )
    expect(shelf).toMatchObject({
      kind: 'manga',
      title: 'Popular Suspense manga',
      viewAllHref: '/search/manga/genre-suspense/sort-popularity',
    })
  })

  it('keeps the era in the View all link', async () => {
    getMangaListItems.mockResolvedValue({
      value: Array.from({ length: 24 }, (_, malId) => ({ malId })),
    })

    const shelf = await mangaShelfService.getShelf(sequence(0, 0.1, 0.26, 0.99))

    expect(shelf).toMatchObject({
      title: 'Popular Mystery manga',
      detail: '2020–Now',
      viewAllHref: '/search/manga/genre-mystery/from-2020/sort-popularity',
    })
  })
})
