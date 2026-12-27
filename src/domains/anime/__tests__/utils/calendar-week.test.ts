import { describe, expect, it } from 'vitest'
import {
  buildWeekSlots,
  episodeNumber,
  knownTotal,
} from '@anime/utils/calendar-week'

const slot = {
  malId: 1,
  broadcastDay: 'Fridays',
  broadcastTime: '23:00',
  airedFrom: '2026-10-02',
  airedTo: null,
}

describe('buildWeekSlots', () => {
  const monday = '2026-12-21'

  it('places the weekly slot on every matching date of the window', () => {
    // Window: the Sunday before the week to the Monday after it
    const dates = buildWeekSlots([slot], monday).map((s) => s.date)
    expect(dates).toEqual(['2026-12-25'])
    const sunday = buildWeekSlots(
      [{ ...slot, broadcastDay: 'Sundays' }],
      monday
    )
    expect(sunday.map((s) => s.date)).toEqual(['2026-12-20', '2026-12-27'])
  })

  it('keeps a title without an hour, without inventing one', () => {
    const [entry] = buildWeekSlots(
      [{ ...slot, broadcastTime: 'Unknown' }],
      monday
    )
    expect(entry.minutes).toBeNull()
  })

  it('drops a title without a day', () => {
    expect(buildWeekSlots([{ ...slot, broadcastDay: null }], monday)).toEqual(
      []
    )
  })

  it('stays inside the airing window', () => {
    expect(
      buildWeekSlots([{ ...slot, airedFrom: '2027-01-01' }], monday)
    ).toEqual([])
    expect(
      buildWeekSlots([{ ...slot, airedTo: '2026-12-18' }], monday)
    ).toEqual([])
  })
})

describe('episodeNumber', () => {
  const aired = [
    { animeId: 1, number: 12, aired: '2026-12-25' },
    { animeId: 1, number: 11, aired: '2026-12-18' },
  ]

  it('is only the episode aired that date', () => {
    expect(episodeNumber(aired, 1, '2026-12-25')).toBe(12)
    expect(episodeNumber(aired, 1, '2027-01-01')).toBeNull()
    expect(episodeNumber(aired, 2, '2026-12-25')).toBeNull()
  })
})

describe('knownTotal', () => {
  it('is unknown once an episode is dated past the stored total', () => {
    expect(knownTotal(12, 19)).toBeNull()
  })

  it('keeps a total the schedule does not contradict', () => {
    expect(knownTotal(25, 22)).toBe(25)
    expect(knownTotal(12, 12)).toBe(12)
    expect(knownTotal(12, null)).toBe(12)
  })

  it('does not invent a total', () => {
    expect(knownTotal(null, 19)).toBeNull()
    expect(knownTotal(null, null)).toBeNull()
  })
})
