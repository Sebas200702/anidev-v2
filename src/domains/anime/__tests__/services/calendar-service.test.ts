import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calendarService } from '@anime/services/calendar'

const repository = vi.hoisted(() => ({
  findWeekly: vi.fn(),
  findAired: vi.fn(),
}))

vi.mock('@anime/repositories/calendar/repository', () => ({
  calendarRepository: repository,
}))

vi.mock('@anime/cache/calendar/cache', () => ({
  calendarWeekCache: {
    wrap: (_key: string, load: () => Promise<unknown>) => load(),
  },
  calendarSeasonCache: {},
  calendarCountsCache: {},
}))

const row = {
  malId: 63367,
  title: 'Anime',
  type: 'TV',
  status: 'Currently Airing',
  score: null,
  members: null,
  episodes: 12,
  broadcastDay: 'Sundays',
  broadcastTime: '09:30',
  airedFrom: '2026-10-04',
  airedTo: null,
  studio: null,
  genres: null,
  hasBanner: false,
  synopsis: null,
}

const weekOf = async (lastDated: number | null) => {
  repository.findWeekly.mockResolvedValue([{ ...row, lastDated }])
  return calendarService.getWeek('2026-12-21')
}

describe('calendarService.getWeek totals', () => {
  beforeEach(() => {
    repository.findAired.mockResolvedValue([
      { animeId: 63367, number: 12, aired: '2026-12-27' },
    ])
  })

  it('drops a stored total the schedule has passed', async () => {
    const week = await weekOf(19)
    expect(week.find((e) => e.date === '2026-12-27')).toMatchObject({
      episode: 12,
      episodes: null,
    })
  })

  it('keeps a stored total the schedule does not contradict', async () => {
    for (const lastDated of [12, 8, null]) {
      const week = await weekOf(lastDated)
      expect(week.map((e) => e.episodes)).toEqual([12, 12])
    }
  })
})
