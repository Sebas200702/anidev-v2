import { describe, expect, it } from 'vitest'
import {
  AIRING_WINDOW_MS,
  dayLabel,
  upcomingSlots,
} from '@anime/utils/airing-next'

const HOUR = 3_600_000
/** Saturday 2026-12-26 21:00 in Japan. */
const NOW = Date.parse('2026-12-26T12:00:00Z')

const slot = (malId: number, day: number, time: string) => ({
  malId,
  title: `A${malId}`,
  type: 'TV',
  score: null,
  day,
  time,
  imageUrl: '',
})

const ids = (slots: { malId: number }[]) => slots.map((s) => s.malId)

describe('upcomingSlots', () => {
  it('orders by instant across the week wrap', () => {
    const found = upcomingSlots(
      [slot(1, 0, '10:00'), slot(2, 6, '23:00'), slot(3, 0, '01:00')],
      NOW,
      AIRING_WINDOW_MS
    )

    expect(ids(found)).toEqual([2, 3, 1])
    expect(found[1].at).toBe(Date.parse('2026-12-26T16:00:00Z'))
  })

  it('leaves out what already aired or airs right now', () => {
    const found = upcomingSlots(
      [slot(1, 6, '20:59'), slot(2, 6, '21:00'), slot(3, 6, '21:01')],
      NOW,
      AIRING_WINDOW_MS
    )

    expect(ids(found)).toEqual([3])
  })

  it('keeps the 36 h edge and nothing past it', () => {
    // 36 h after Saturday 21:00 is Monday 09:00.
    const found = upcomingSlots(
      [slot(1, 1, '09:00'), slot(2, 1, '09:01')],
      NOW,
      AIRING_WINDOW_MS
    )

    expect(AIRING_WINDOW_MS).toBe(36 * HOUR)
    expect(ids(found)).toEqual([1])
  })

  it('reads 25:30 as the night after its broadcast day', () => {
    const [found] = upcomingSlots([slot(1, 6, '25:30')], NOW, AIRING_WINDOW_MS)

    expect(found.at).toBe(Date.parse('2026-12-26T16:30:00Z'))
  })

  it("finds yesterday's late-night slot while it is still to come", () => {
    // Saturday 00:30 in Japan; Friday 25:30 is one hour away.
    const [found] = upcomingSlots(
      [slot(1, 5, '25:30')],
      Date.parse('2026-12-25T15:30:00Z'),
      AIRING_WINDOW_MS
    )

    expect(found.at).toBe(Date.parse('2026-12-25T16:30:00Z'))
  })

  it('never lists an unknown or impossible time', () => {
    const found = upcomingSlots(
      [slot(1, 6, 'Unknown'), slot(2, 6, '30:00')],
      NOW,
      AIRING_WINDOW_MS
    )

    expect(found).toEqual([])
  })
})

describe('dayLabel', () => {
  it('is relative to the date of the given zone', () => {
    const at = Date.parse('2026-12-26T16:00:00Z')

    expect(dayLabel(at, NOW, 'Asia/Tokyo')).toBe('Tomorrow')
    expect(dayLabel(at, NOW, 'America/Bogota')).toBe('Today')
    expect(dayLabel(at + 48 * HOUR, NOW, 'America/Bogota')).toBe('Mon')
  })
})
