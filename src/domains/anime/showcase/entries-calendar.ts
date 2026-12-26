/**
 * Showcase entries of `/calendar`.
 *
 * @module domains/anime/showcase/entries-calendar
 */
import { CalendarCard } from '@anime/components/calendar-card'
import { CalendarHero, CalendarViews } from '@anime/components/calendar-hero'
import { CalendarSeason } from '@anime/components/calendar-season'
import { CalendarWeek } from '@anime/components/calendar-week'
import { CalendarZone } from '@anime/components/calendar-zone'
import {
  calendarCountsFixture,
  calendarSeasonFixture,
  calendarWeekFixture,
} from '@anime/fixtures'
import { parseSeasonPage } from '@anime/utils/calendar-url'
import type { ShowcaseEntry } from '@components/showcase'
import { mangaCalendarFixture } from '@manga/fixtures/manga-calendar'

const [slot] = calendarWeekFixture
const now = Date.parse('2026-12-25T13:45:00Z')

export const animeCalendarEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'calendar-card',
    title: 'CalendarCard',
    owner: 'anime',
    summary: 'Cover card of a slot, a chapter or a premiere.',
    component: CalendarCard,
    fixture: {
      href: '/anime/1/cowboy-bebop',
      title: slot.title,
      posterUrl: slot.posterUrl,
      artUrl: slot.artUrl,
      score: slot.score,
      genres: slot.genres,
      kind: 'anime',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: ['anime', 'manga'],
      },
      { name: 'wide', label: 'Wide cover', kind: 'boolean' },
    ],
  },
  {
    slug: 'calendar-hero',
    title: 'CalendarHero',
    owner: 'anime',
    summary: "Today's date, the next episode and the wall calendar.",
    component: CalendarHero,
    fixture: {
      today: slot.date,
      now,
      view: 'week',
      next: {
        title: slot.title,
        href: '/anime/1/cowboy-bebop',
        posterUrl: slot.posterUrl,
        artUrl: slot.artUrl,
        at: now + 15 * 60_000,
      },
    },
    controls: [
      {
        name: 'view',
        label: 'View',
        kind: 'select',
        options: ['week', 'season'],
      },
    ],
  },
  {
    slug: 'calendar-views',
    title: 'CalendarViews',
    owner: 'anime',
    summary: 'Week and Season tabs.',
    component: CalendarViews,
    fixture: { view: 'week' },
    controls: [
      {
        name: 'view',
        label: 'View',
        kind: 'select',
        options: ['week', 'season'],
      },
    ],
  },
  {
    slug: 'calendar-zone',
    title: 'CalendarZone',
    owner: 'anime',
    summary: 'Time-zone line with its picker.',
    component: CalendarZone,
    fixture: {},
    controls: [],
  },
  {
    slug: 'calendar-week',
    title: 'CalendarWeek',
    owner: 'anime',
    summary: 'Day tabs and the episodes or chapters of the selected day.',
    component: CalendarWeek,
    fixture: {
      episodes: calendarWeekFixture,
      chapters: mangaCalendarFixture,
      monday: '2026-12-21',
      day: slot.date,
      today: slot.date,
      kind: 'anime',
      isPinned: true,
    },
    controls: [
      {
        name: 'kind',
        label: 'Kind',
        kind: 'select',
        options: ['anime', 'manga'],
      },
      { name: 'episodes', label: 'Episodes', kind: 'json' },
      { name: 'chapters', label: 'Chapters', kind: 'json' },
    ],
  },
  {
    slug: 'calendar-season',
    title: 'CalendarSeason',
    owner: 'anime',
    summary: 'Year, season tiles, filters and premieres.',
    component: CalendarSeason,
    fixture: {
      state: parseSeasonPage(new URLSearchParams(), now),
      counts: calendarCountsFixture,
      items: calendarSeasonFixture,
    },
    controls: [{ name: 'items', label: 'Titles', kind: 'json' }],
  },
]
