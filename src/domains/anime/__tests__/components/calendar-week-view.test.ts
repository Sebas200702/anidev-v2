/**
 * Unit tests for the week the server writes, one kind at a time.
 *
 * @module domains/anime/__tests__/components/calendar-week-view
 */
import {
  buildWeekView,
  upcomingSlots,
} from '@anime/components/calendar-week/helpers'
import { calendarWeekFixture } from '@anime/fixtures'
import { mangaCalendarFixture } from '@manga/fixtures/manga-calendar'
import { describe, expect, it } from 'vitest'

const [slot] = calendarWeekFixture // Fri 2026-12-25 23:00 JST
const [chapter] = mangaCalendarFixture
// The second slot belongs to the days around the week.
const episodes = [slot, { ...slot, malId: 2, date: '2026-12-28' }]
const chapters = [{ ...chapter, date: slot.date }]
const view = (kind: 'anime' | 'manga') =>
  buildWeekView(episodes, chapters, '2026-12-21', slot.date, kind)

describe('buildWeekView', () => {
  it('holds only the episodes in the anime view', () => {
    const { anime, manga, selected, totals } = view('anime')
    expect(anime.map((e) => e.isShown)).toEqual([true, false])
    expect(manga).toEqual([])
    expect(selected).toMatchObject({ episodes: 1, chapters: 0 })
    expect(totals).toEqual({ anime: 1, manga: 1 })
  })

  it('holds only the chapters in the manga view', () => {
    const { anime, manga, selected, totals } = view('manga')
    expect(anime).toEqual([])
    expect(manga.map((e) => e.isShown)).toEqual([true])
    expect(selected).toMatchObject({ episodes: 0, chapters: 1 })
    expect(totals).toEqual({ anime: 1, manga: 1 })
  })
})

describe('upcomingSlots', () => {
  it('lists the slots still to air, soonest first', () => {
    const now = Date.parse('2026-12-25T13:00:00Z')
    const tba = { ...slot, malId: 3, minutes: null }
    const list = upcomingSlots([...[...episodes].reverse(), tba], now)
    expect(list.map((s) => s.href.split('/')[2])).toEqual(['1', '2'])
    expect(list[0]).toMatchObject({ title: slot.title, at: now + 3_600_000 })
    expect(upcomingSlots(episodes, Date.parse('2027-01-01'))).toEqual([])
  })
})
