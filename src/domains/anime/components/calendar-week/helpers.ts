/**
 * The week as the server writes it: Japan time. The browser then moves every
 * entry to the viewer's zone.
 *
 * @module domains/anime/components/calendar-week/helpers
 */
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
  const days = summarizeWeek([...anime, ...manga], monday, JST_ZONE)
  const total = (list: readonly { date: string }[]) =>
    list.filter((e) => weekStart(e.date) === monday).length
  return {
    anime: anime.map((e) => ({
      ...e,
      isShown: entryDate(e, JST_ZONE) === day,
    })),
    manga: manga.map((e) => ({ ...e, isShown: e.date === day })),
    days,
    selected: days.find((entry) => entry.date === day) ?? days[0],
    totals: { anime: total(episodes), manga: total(chapters) },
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
