/**
 * The week as the server writes it: Japan time. The browser then moves every
 * entry to the viewer's zone.
 *
 * @module domains/anime/components/calendar-week/helpers
 */
import type { CalendarEpisode } from '@anime/types'
import {
  compareEntries,
  entryDate,
  summarizeWeek,
} from '@anime/utils/calendar-agenda'
import { broadcastInstant, JST_ZONE } from '@anime/utils/calendar-time'
import type { CalendarChapter } from '@manga/types'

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

export const buildWeekView = (
  episodes: readonly CalendarEpisode[],
  chapters: readonly CalendarChapter[],
  monday: string,
  day: string
) => {
  const anime = episodes.map(toEpisodeEntry).sort(compareEntries)
  const manga = chapters.map(toChapterEntry)
  const days = summarizeWeek([...manga, ...anime], monday, JST_ZONE)
  return {
    anime: anime.map((e) => ({
      ...e,
      isShown: entryDate(e, JST_ZONE) === day,
    })),
    manga: manga.map((e) => ({ ...e, isShown: e.date === day })),
    days,
    selected: days.find((entry) => entry.date === day) ?? days[0],
  }
}
