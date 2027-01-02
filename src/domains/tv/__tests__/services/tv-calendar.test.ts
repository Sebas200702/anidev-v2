import { calendarService } from '@anime/services/calendar'
import type { CalendarEpisode } from '@anime/types'
import { tvCalendarService } from '@tv/services/tv-calendar'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    APP_BASE_URL: 'http://localhost:4321',
    DATABASE_URL: 'postgres://localhost/test',
  },
}))

const slot = (malId: number, date: string, minutes: number | null) =>
  ({ malId, date, minutes, episode: 1 }) as CalendarEpisode

describe('tv calendar', () => {
  afterEach(() => vi.restoreAllMocks())

  it('joins two weeks without repeating a slot, each day by hour', async () => {
    const shared = slot(1, '2026-12-28', 600)
    const week = vi
      .spyOn(calendarService, 'getWeek')
      .mockResolvedValueOnce([shared])
      .mockResolvedValueOnce([
        shared,
        slot(3, '2026-12-28', null),
        slot(2, '2026-12-28', 60),
      ])
    // Saturday 26 December, noon in Japan.
    const days = await tvCalendarService.getDays(Date.UTC(2026, 11, 26, 3))
    expect(week).toHaveBeenCalledTimes(2)
    expect(days[0]?.date).toBe('2026-12-25')
    expect(days).toHaveLength(8)
    const monday = days.find(({ date }) => date === '2026-12-28')
    expect(monday?.episodes.map(({ malId }) => malId)).toEqual([2, 1, 3])
  })
})
