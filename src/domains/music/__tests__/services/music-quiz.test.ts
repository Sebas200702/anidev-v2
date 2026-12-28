import { beforeEach, describe, expect, it, vi } from 'vitest'

const getMusicListItems = vi.fn()
vi.mock('@music/services/music-list', () => ({
  musicListService: { getMusicListItems },
}))

const { musicQuizService } = await import('@music/services/music-quiz')

const pool = Array.from({ length: 12 }, (_, index) => ({ id: index + 1 }))

beforeEach(() => {
  getMusicListItems.mockResolvedValue({ value: pool })
})

describe('musicQuizService.getOpenings', () => {
  it('draws six openings that were not just asked', async () => {
    const openings = await musicQuizService.getOpenings([1, 2, 3, 4, 5, 6])

    expect(openings.map(({ id }) => id).toSorted((a, b) => a - b)).toEqual([
      7, 8, 9, 10, 11, 12,
    ])
    expect(getMusicListItems).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'OP', sort: 'popularity' })
    )
  })

  it('repeats when too few others remain', async () => {
    const openings = await musicQuizService.getOpenings(
      pool.slice(0, 10).map(({ id }) => id)
    )

    expect(openings).toHaveLength(6)
  })
})
