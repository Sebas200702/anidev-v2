/**
 * The week as the server writes it: Japan time. The browser then moves every
 * entry to the viewer's zone.
 *
 * @module domains/anime/components/calendar-week/helpers
 */
import { clientText } from '@shared/i18n/translate/client'
import type { NextOnAir } from '@anime/components/calendar-hero/types'
import type { CalendarEpisode } from '@anime/types'
import {
  compareEntries,
  entryDate,
  summarizeWeek,
} from '@anime/utils/calendar-agenda'
import {
  broadcastInstant,
  JST_ZONE,
  weekStart,
} from '@anime/utils/calendar-time'
import type { CalendarChapter } from '@manga/types'
import { buildCatalogHref } from '@utils/entity-route'
import type { CalendarKind } from './types'

export const toEpisodeEntry = (episode: CalendarEpisode) => ({
  ...episode,
  kind: 'anime' as const,
  at:
    episode.minutes === null
      ? null
      : broadcastInstant(episode.date, episode.minutes),
  cover: episode.posterUrl,
})

export const toChapterEntry = (chapter: CalendarChapter) => ({
  ...chapter,
  kind: 'manga' as const,
  at: null,
  cover: chapter.posterUrl,
})

/** The first cards on screen load their poster without waiting. */
const PRIORITY_CARDS = 2

const placeCards = <T>(list: T[], isShown: (entry: T) => boolean) => {
  let shown = 0
  return list.map((entry) => {
    const visible = isShown(entry)
    const isPriority = visible && shown++ < PRIORITY_CARDS
    return { ...entry, isShown: visible, isPriority }
  })
}

/** A day of chapters as its title reads; nothing for an empty day. */
const chapterNote = (cards: number, total: number) => {
  if (total === 0) return ''
  return cards < total
    ? clientText('{shown} most followed of {total} chapters', {
        shown: cards,
        total,
      })
    : clientText('{count} chapters', { count: total })
}

/** The week of one kind; `totals` counts both, without the days around it. */
export const buildWeekView = (
  episodes: readonly CalendarEpisode[],
  chapters: readonly CalendarChapter[],
  monday: string,
  day: string,
  kind: CalendarKind
) => {
  const anime =
    kind === 'anime' ? episodes.map(toEpisodeEntry).sort(compareEntries) : []
  const manga = kind === 'manga' ? chapters.map(toChapterEntry) : []
  // Chapters are capped per day: their counts are the server's totals.
  const published = new Map(chapters.map((c) => [c.date, c.dayTotal]))
  const days = summarizeWeek([...anime, ...manga], monday, JST_ZONE).map(
    (entry) => {
      if (kind === 'anime') return { ...entry, note: undefined }
      const total = published.get(entry.date) ?? 0
      return {
        ...entry,
        chapters: total,
        note: chapterNote(entry.chapters, total),
      }
    }
  )
  return {
    anime: placeCards(anime, (e) => entryDate(e, JST_ZONE) === day),
    manga: placeCards(manga, (e) => e.date === day),
    days,
    selected: days.find((entry) => entry.date === day) ?? days[0],
    totals: {
      anime: episodes.filter((e) => weekStart(e.date) === monday).length,
      manga: [...published].reduce(
        (sum, [date, total]) =>
          weekStart(date) === monday ? sum + total : sum,
        0
      ),
    },
  }
}

/** The episodes still to air at `now`, soonest first. */
export const upcomingSlots = (
  episodes: readonly CalendarEpisode[],
  now: number
): NextOnAir[] =>
  episodes
    .map(toEpisodeEntry)
    .sort(compareEntries)
    .flatMap(({ malId, title, posterUrl, artUrl, at }) =>
      at !== null && at >= now
        ? [
            {
              title,
              href: buildCatalogHref('anime', malId, title),
              posterUrl,
              artUrl,
              at,
            },
          ]
        : []
    )
