import { describe, expect, it } from 'vitest'
import {
  compareEntries,
  nextOnAir,
  summarizeWeek,
  type AgendaEntry,
} from '@anime/utils/calendar-agenda'

const entry = (extra: Partial<AgendaEntry>): AgendaEntry => ({
  kind: 'anime',
  date: '2026-12-25',
  at: Date.parse('2026-12-25T14:00:00Z'), // Fri 23:00 JST
  cover: '/c',
  ...extra,
})

describe('summarizeWeek', () => {
  const entries = [
    entry({ cover: '/late' }),
    // Sat 01:00 JST is still Friday in Bogota
    entry({ date: '2026-12-26', at: Date.parse('2026-12-25T16:00:00Z') }),
    entry({ at: null, cover: '/tba' }),
    entry({ kind: 'manga', at: null, cover: '/manga' }),
  ]

  it('counts by the viewer date; chapters keep their date', () => {
    const friday = summarizeWeek(entries, '2026-12-21', 'America/Bogota')[4]
    expect(friday).toMatchObject({
      date: '2026-12-25',
      episodes: 3,
      chapters: 1,
      covers: ['/manga', '/late', '/c'],
    })
  })

  it('moves a slot to Saturday in Japan', () => {
    const days = summarizeWeek(entries, '2026-12-21', 'Asia/Tokyo')
    expect(days[5].episodes).toBe(1)
    expect(days).toHaveLength(7)
  })
})

describe('compareEntries', () => {
  it('puts chapters first and titles without an hour last', () => {
    const list = [
      entry({ at: null, cover: 'tba' }),
      entry({ cover: 'b' }),
      entry({ at: Date.parse('2026-12-25T13:00:00Z'), cover: 'a' }),
      entry({ kind: 'manga', at: null, cover: 'm' }),
    ]
    expect(list.sort(compareEntries).map((e) => e.cover)).toEqual([
      'm',
      'a',
      'b',
      'tba',
    ])
  })
})

describe('nextOnAir', () => {
  it('is the first slot still to air', () => {
    const entries = [
      entry({ at: null }),
      entry({ cover: 'later', at: 3000 }),
      entry({ cover: 'next', at: 2000 }),
      entry({ cover: 'aired', at: 500 }),
    ]
    expect(nextOnAir(entries, 1000)?.cover).toBe('next')
    expect(nextOnAir(entries, 4000)).toBeUndefined()
  })
})
