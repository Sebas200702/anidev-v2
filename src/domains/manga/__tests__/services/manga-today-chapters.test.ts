import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTodayChapters } from '@manga/services/manga-landing/today'

const getChapters = vi.hoisted(() => vi.fn())
const findChapterNumbers = vi.hoisted(() => vi.fn())

vi.mock('@manga/services/manga-calendar/service', () => ({
  mangaCalendarService: { getChapters },
}))
vi.mock('@manga/repositories/manga-landing/repository', () => ({
  mangaLandingRepository: { findChapterNumbers },
}))
vi.mock('@manga/services/manga-landing/today-cache', () => ({
  todayChaptersCache: { wrap: (_: string, load: () => unknown) => load() },
}))

const NOW = Date.parse('2026-12-27T03:00:00Z')

const chapter = (malId: number, date: string) => ({
  malId,
  title: `M${malId}`,
  score: 7,
  date,
  dayTotal: 40,
  magazine: 'Jump',
  genres: [],
  posterUrl: `/media/manga/${malId}/cover/large`,
})

beforeEach(() => {
  getChapters.mockResolvedValue([])
  findChapterNumbers.mockResolvedValue([])
})

describe('loadTodayChapters', () => {
  it('asks the calendar for the days a viewer can call today', async () => {
    await loadTodayChapters(NOW)

    expect(getChapters).toHaveBeenCalledWith('2026-12-25', '2026-12-28')
  })

  it('gives each card its chapter number', async () => {
    getChapters.mockResolvedValue([
      chapter(1, '2026-12-27'),
      chapter(2, '2026-12-27'),
    ])
    findChapterNumbers.mockResolvedValue([
      { malId: 1, date: '2026-12-27', number: '94.20' },
    ])

    const cards = await loadTodayChapters(NOW)

    expect(cards[0]).toEqual({
      malId: 1,
      title: 'M1',
      date: '2026-12-27',
      dayTotal: 40,
      chapter: 94.2,
      magazine: 'Jump',
      imageUrl: '/media/manga/1/cover/large',
    })
    expect(cards[1].chapter).toBeNull()
  })

  it('keeps the twelve most followed of each date', async () => {
    getChapters.mockResolvedValue(
      Array.from({ length: 30 }, (_, i) =>
        chapter(i + 1, i < 15 ? '2026-12-26' : '2026-12-27')
      )
    )

    const cards = await loadTodayChapters(NOW)

    expect(cards).toHaveLength(24)
    expect(cards[0].date).toBe('2026-12-27')
    expect(cards[0].malId).toBe(16)
  })
})
