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
      viewAllHref: '/search/music/format-op/sort-popularity',
    })
  })
})
