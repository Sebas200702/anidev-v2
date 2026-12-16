/**
 * Unit tests for the manga home shelf service.
 *
 * @module domains/manga/__tests__/services/manga-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getMangaListItems = vi.fn()

vi.mock('@manga/services/manga-service', () => ({
  mangaListService: { getMangaListItems },
}))

const { mangaShelfService } = await import('@manga/services/manga-shelf')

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
})
