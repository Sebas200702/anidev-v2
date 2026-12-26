import { describe, expect, it } from 'vitest'
import { airingOn, formatJstDate, getJstDay, toWeekday } from '@anime/utils/jst'

const slot = (malId: number, day: number, time: string) => ({
  malId,
  title: `A${malId}`,
  type: 'TV',
  score: null,
  day,
  time,
  imageUrl: '',
})

describe('getJstDay', () => {
  it('reads the weekday in Japan, not in UTC', () => {
    // Friday 2026-12-25 23:00 UTC is already Saturday in Japan.
    expect(getJstDay(new Date('2026-12-25T23:00:00Z'))).toBe(6)
    expect(getJstDay(new Date('2026-12-25T10:00:00Z'))).toBe(5)
  })

  it('writes the date as the landing shows it', () => {
    expect(formatJstDate(new Date('2026-12-25T10:00:00Z'))).toBe(
      'Friday, December 25'
    )
  })
})

describe('toWeekday', () => {
  it('reads singular and plural day names', () => {
    expect(toWeekday('Fridays')).toBe(5)
    expect(toWeekday('monday')).toBe(1)
  })

  it('never guesses a day', () => {
    expect(toWeekday('Unknown')).toBeNull()
    expect(toWeekday(null)).toBeNull()
    expect(toWeekday('')).toBeNull()
  })
})

describe('airingOn', () => {
  it('keeps the slots of one day, in order of the clock', () => {
    const slots = [
      slot(1, 5, '23:00'),
      slot(2, 4, '01:00'),
      slot(3, 5, '17:00'),
    ]
    expect(airingOn(slots, 5).map((s) => s.malId)).toEqual([3, 1])
  })
})
