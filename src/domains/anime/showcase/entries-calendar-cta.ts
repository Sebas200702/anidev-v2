/**
 * Showcase entry of the closing CTA of `/calendar`.
 *
 * @module domains/anime/showcase/entries-calendar-cta
 */
import { CalendarCta } from '@anime/components/calendar-cta'
import { calendarWeekFixture } from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'

export const animeCalendarCtaEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'calendar-cta',
    title: 'CalendarCta',
    owner: 'anime',
    summary:
      "Closing CTA of /calendar: build your week from this week's shows.",
    component: CalendarCta,
    fixture: {
      episodes: calendarWeekFixture,
      monday: '2026-12-21',
      season: 'Fall 2026',
    },
    controls: [{ name: 'season', label: 'Season', kind: 'text' }],
  },
]
