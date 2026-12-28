import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadRecentEpisodes } from '@anime/services/anime-landing/recent'

const getWeek = vi.hoisted(() => vi.fn())
const findEpisodes = vi.hoisted(() => vi.fn())

vi.mock('@anime/services/calendar/service', () => ({
  calendarService: { getWeek },
}))
vi.mock('@anime/repositories/anime-landing/repository', () => ({
  animeLandingRepository: { findEpisodes },
}))

/** Sunday 2026-12-27 12:00 in Japan. */
const NOW = Date.parse('2026-12-27T03:00:00Z')

const slot = (
  malId: number,
  date: string,
  episode: number | null,
  minutes: number | null = 600
) => ({ malId, title: `A${malId}`, date, minutes, episode })

beforeEach(() => {
  vi.clearAllMocks()
  getWeek.mockResolvedValue([
    slot(1, '2026-12-26', 13, 1380),
    slot(2, '2026-12-27', 4, 660),
    slot(3, '2026-12-27', 7, 1320),
    slot(4, '2026-12-25', 2, 600),
    slot(5, '2026-12-27', null, 600),
    slot(6, '2026-12-27', 3, null),
  ])
  findEpisodes.mockResolvedValue([
    { animeId: 1, number: 13, id: 101, title: 'The last one' },
    { animeId: 2, number: 4, id: 204, title: 'Episode 4' },
    { animeId: 3, number: 7, id: 307, title: 'Later today' },
    { animeId: 4, number: 2, id: 402, title: 'Two days old' },
  ])
})

describe('loadRecentEpisodes', () => {
  it('keeps numbered slots a day around now, newest first', async () => {
    const episodes = await loadRecentEpisodes(NOW)

    expect(episodes.map((e) => e.malId)).toEqual([3, 2, 1])
    expect(episodes[2]).toEqual({
      malId: 1,
      title: 'A1',
      number: 13,
      episodeTitle: 'The last one',
      at: Date.parse('2026-12-26T14:00:00Z'),
      imageUrl: expect.stringContaining('/media/episode/101/thumbnail'),
    })
  })

  it('drops a title that only repeats the number', async () => {
    const episodes = await loadRecentEpisodes(NOW)

    expect(episodes[1].episodeTitle).toBeNull()
  })

  it('reads the weeks of both ends once each', async () => {
    await loadRecentEpisodes(NOW - 2 * 86_400_000)

    expect(getWeek.mock.calls).toEqual([['2026-12-21']])
  })

  it('reads two weeks across a Monday', async () => {
    await loadRecentEpisodes(Date.parse('2026-12-28T01:00:00Z'))

    expect(getWeek.mock.calls).toEqual([['2026-12-21'], ['2026-12-28']])
  })
})
