/**
 * Unit tests for the music home shelf service.
 *
 * @module domains/music/__tests__/services/music-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getMusicListItems = vi.fn()

vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicListItems },
}))

const { musicShelfService } = await import('@music/services/music-shelf')

const sequence =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0

describe('musicShelfService.getShelf', () => {
  it('draws a theme type over the music list, most popular first', async () => {
    const list = Array.from({ length: 24 }, (_, id) => ({ id }))
    getMusicListItems.mockResolvedValue({ value: list })

    const shelf = await musicShelfService.getShelf(() => 0)

    expect(getMusicListItems).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'popularity', type: 'OP' })
    )
    expect(shelf).toMatchObject({
      kind: 'music',
      title: 'Popular anime openings',
      kanji: 'オープニング',
      viewAllHref: '/search/music/format-op/from-2000/to-2012/sort-popularity',
    })
  })

  it('keeps the era in the View all link', async () => {
    getMusicListItems.mockResolvedValue({
      value: Array.from({ length: 24 }, (_, id) => ({ id })),
    })

    const shelf = await musicShelfService.getShelf(sequence(0, 0.1, 0, 0.99))

    expect(shelf).toMatchObject({
      detail: '2020–Now',
      viewAllHref: '/search/music/format-op/from-2020/sort-popularity',
    })
  })
})
