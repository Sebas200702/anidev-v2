import { describe, expect, it } from 'vitest'
import {
  addDays,
  broadcastInstant,
  countdownLabel,
  dayTitle,
  jstLabel,
  shortDay,
  weekRange,
  formatClock,
  jstDateOf,
  localSlot,
  parseBroadcastTime,
  weekStart,
  weekdayOf,
  zoneLabel,
  zonedParts,
} from '@anime/utils/calendar-time'

const BOGOTA = 'America/Bogota'

describe('parseBroadcastTime', () => {
  it('reads minutes of the day, late-night notation included', () => {
    expect(parseBroadcastTime('23:00')).toBe(1380)
    expect(parseBroadcastTime('25:30')).toBe(1530)
  })

  it('never invents an hour', () => {
    expect(parseBroadcastTime(null)).toBeNull()
    expect(parseBroadcastTime('')).toBeNull()
    expect(parseBroadcastTime('Unknown')).toBeNull()
    expect(parseBroadcastTime('99:00')).toBeNull()
  })
})

describe('JST to the viewer zone', () => {
  it('turns a JST slot into an instant', () => {
    const at = broadcastInstant('2026-12-25', 1380)
    expect(new Date(at).toISOString()).toBe('2026-12-25T14:00:00.000Z')
  })

  it('keeps the day going west when the hour allows', () => {
    const local = zonedParts(broadcastInstant('2026-12-25', 1380), BOGOTA)
    expect(local).toEqual({ date: '2026-12-25', minutes: 540 })
  })

  it('moves the slot to the previous day', () => {
    const local = zonedParts(broadcastInstant('2026-12-26', 60), BOGOTA)
    expect(local).toEqual({ date: '2026-12-25', minutes: 660 })
  })

  it('moves the slot to the next day going east of Japan', () => {
    const at = broadcastInstant('2026-12-25', 1380)
    expect(zonedParts(at, 'Pacific/Auckland')).toEqual({
      date: '2026-12-26',
      minutes: 180,
    })
  })

  it('reads the JST date of an instant', () => {
    expect(jstDateOf(Date.parse('2026-12-25T15:30:00Z'))).toBe('2026-12-26')
  })

  it('converts a weekly slot to the local weekday and hour', () => {
    // Saturday 01:23 JST is Friday 11:23 in Bogota
    expect(
      localSlot(6, 83, BOGOTA, Date.parse('2026-12-25T00:00:00Z'))
    ).toEqual({ weekday: 5, minutes: 683 })
  })
})

describe('calendar dates', () => {
  it('finds the Monday of a week, Sunday included', () => {
    expect(weekStart('2026-12-25')).toBe('2026-12-21')
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
    expect(weekStart('2026-12-21')).toBe('2026-12-21')
  })

  it('adds days across years', () => {
    expect(addDays('2026-12-28', 6)).toBe('2027-01-03')
    expect(weekdayOf('2027-01-03')).toBe(0)
  })
})

describe('labels', () => {
  it('writes a clock', () => {
    expect(formatClock(540)).toBe('09:00')
    expect(formatClock(1530)).toBe('01:30')
  })

  it('counts down to a slot', () => {
    expect(countdownLabel(15 * 60_000)).toBe('Airs in 15 min')
    expect(countdownLabel(125 * 60_000)).toBe('Airs in 2 h 5 min')
    expect(countdownLabel(120 * 60_000)).toBe('Airs in 2 h')
    expect(countdownLabel(50 * 3_600_000)).toBe('Airs in 2 d')
    expect(countdownLabel(0)).toBe('On air now')
  })

  it('names the zone and its distance to Japan', () => {
    const now = Date.parse('2026-12-25T13:45:00Z')
    expect(zoneLabel(BOGOTA, now)).toEqual({
      city: 'Bogota',
      offset: 'UTC−5',
      japan: 'Japan (JST) is 14 h ahead',
    })
    expect(zoneLabel('Asia/Tokyo', now).japan).toBe('Japan (JST) time')
    expect(zoneLabel('Asia/Kolkata', now)).toMatchObject({
      offset: 'UTC+5:30',
      japan: 'Japan (JST) is 3 h 30 min ahead',
    })
    expect(zoneLabel('Pacific/Auckland', now).japan).toBe(
      'Japan (JST) is 4 h behind'
    )
  })
})

describe('week copy', () => {
  it('writes day titles and week ranges', () => {
    expect(dayTitle('2026-12-25')).toBe('Friday 25 December')
    expect(shortDay('2026-12-25')).toBe('Fri 25 Dec')
    expect(weekRange('2026-12-21')).toBe('21 to 27 December')
    expect(weekRange('2026-12-28')).toBe('28 December to 3 January')
  })

  it('keeps an unknown hour unknown', () => {
    expect(jstLabel('2026-12-25', null)).toBe('JST Fri')
    expect(jstLabel('2026-12-25', 1500)).toBe('JST Fri 01:00')
  })
})
