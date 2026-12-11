/**
 * Unit tests for the music home shelf service.
 *
 * @module domains/music/__tests__/services/music-shelf-service
 */
import { describe, expect, it, vi } from 'vitest'

const getMusicList = vi.fn()

vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicList },
}))

const { musicShelfService } = await import('@music/services/music-shelf')

describe('musicShelfService.getShelf', () => {
  it('draws a theme type over the music list, most popular first', async () => {
    const list = Array.from({ length: 24 }, (_, id) => ({ id }))
    getMusicList.mockResolvedValue({ value: { list, total: 24 } })

    const shelf = await musicShelfService.getShelf(() => 0)

    expect(getMusicList).toHaveBeenCalledWith(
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
