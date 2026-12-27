import { describe, expect, it } from 'vitest'
import { calendarHref, parseWeekParams } from '@anime/utils/calendar-url'

const now = Date.parse('2026-12-25T13:00:00Z') // Fri 22:00 JST
const parse = (query: string) =>
  parseWeekParams(new URLSearchParams(query), now)

describe('parseWeekParams', () => {
  it('opens today of the Japanese week', () => {
    expect(parse('')).toEqual({
      today: '2026-12-25',
      monday: '2026-12-21',
      day: '2026-12-25',
      kind: 'anime',
      isPinned: false,
    })
  })

  it('reads the week, the day and the kind', () => {
    expect(parse('week=2027-01-06&day=2027-01-07&kind=manga')).toMatchObject({
      monday: '2027-01-04',
      day: '2027-01-07',
      kind: 'manga',
      isPinned: true,
    })
  })

  it('falls back on values it cannot read', () => {
    expect(parse('week=2026-13-01&day=x&kind=music')).toEqual(parse(''))
    expect(parse('week=2027-01-04')).toMatchObject({ day: '2027-01-04' })
  })

  it('reads anything but manga as anime', () => {
    for (const kind of ['all', 'anime', 'music', '']) {
      expect(parse(`kind=${kind}`).kind).toBe('anime')
    }
  })

  it('keeps weeks within a year of today', () => {
    expect(parse('week=1999-01-04').monday).toBe('2026-12-21')
  })
})

describe('calendarHref', () => {
  it('writes only the manga kind', () => {
    expect(calendarHref({ kind: 'anime' })).toBe('/calendar')
    expect(calendarHref({ day: '2026-12-25', kind: 'manga' })).toBe(
      '/calendar?day=2026-12-25&kind=manga'
    )
  })

  it('skips empty params', () => {
    expect(calendarHref({ week: '2026-12-21', kind: null })).toBe(
      '/calendar?week=2026-12-21'
    )
    expect(calendarHref()).toBe('/calendar')
  })
})
