/**
 * The shows of the calendar closing CTA and how a week is saved.
 *
 * @module domains/anime/__tests__/components/calendar-cta
 */
import { describe, expect, it, vi } from 'vitest'
import { pickWeekShows } from '@anime/components/calendar-cta/picks'
import { saveWeek } from '@anime/components/calendar-cta/save'
import { describeSlot } from '@anime/components/calendar-cta/week'
import type { CalendarEpisode } from '@anime/types'

const slot = (over: Partial<CalendarEpisode>): CalendarEpisode => ({
  malId: 1,
  title: 'A',
  score: 8,
  studio: null,
  genres: [],
  posterUrl: '/p',
  artUrl: '/a',
  date: '2026-12-25',
  minutes: 1380,
  episode: 1,
  episodes: 12,
  ...over,
})

describe('pickWeekShows', () => {
  it('lists each timed title of the week once, best scored first', () => {
    const shows = pickWeekShows(
      [
        slot({ malId: 1, score: 7 }),
        slot({ malId: 2, score: 9 }),
        slot({ malId: 2, date: '2026-12-26' }),
        slot({ malId: 3, minutes: null }),
        slot({ malId: 4, date: '2026-12-20' }),
      ],
      '2026-12-21'
    )
    expect(shows.map(({ malId }) => malId)).toEqual([2, 1])
  })
})

describe('describeSlot', () => {
  it('moves a Japanese slot to the viewer zone', () => {
    const at = Date.parse('2026-12-25T14:00:00Z')
    expect(describeSlot(at, 'Asia/Tokyo')).toEqual({ day: 4, time: '23:00' })
    expect(describeSlot(at, 'America/Bogota')).toEqual({
      day: 4,
      time: '09:00',
    })
  })
})

describe('saveWeek', () => {
  const deps = (listed: number[] | null) => ({
    ensureSession: vi.fn(async () => true),
    fetchUserLists: vi.fn(
      async () =>
        listed?.map((animeId) => ({
          animeId,
          status: 'watching' as const,
        })) ?? null
    ),
    writeList: vi.fn(async (_action: string, _request: unknown) => ({
      ok: true,
      message: '',
    })),
    publishListStatus: vi.fn(),
  })

  it('adds as plan to watch and keeps what is already listed', async () => {
    const calls = deps([2])
    const result = await saveWeek([1, 2], calls)
    expect(result).toEqual({ added: [1], kept: 1, failed: 0 })
    expect(calls.writeList).toHaveBeenCalledTimes(1)
    expect(calls.publishListStatus).toHaveBeenCalledWith(1, 'plan_to_watch')
  })

  it('writes nothing when the lists cannot be read', async () => {
    const calls = deps(null)
    expect(await saveWeek([1], calls)).toEqual({
      added: [],
      kept: 0,
      failed: 1,
    })
    expect(calls.writeList).not.toHaveBeenCalled()
  })
})
