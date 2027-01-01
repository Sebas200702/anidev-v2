/**
 * One thing to watch, one to read and one to play after the news.
 *
 * @module domains/tv/services/tv-news-picks/service
 */
import { calendarService } from '@anime/services/calendar'
import { addDays } from '@anime/utils/calendar-time'
import { parseWeekParams } from '@anime/utils/calendar-url'
import { getAnimeSeason } from '@layouts/components/header/season'
import { mangaCalendarService } from '@manga/services/manga-calendar'
import { musicLandingService } from '@music/services/music-landing'
import { buildNewsPicks } from '@news/components/news-cta/picks'
import type { NewsPicks } from '@news/components/news-cta/types'
import type { Locale } from '@shared/i18n/locales'

/** @returns Only the ones that have data; a source that fails is left out */
export const loadTvNewsPicks = async (
  now: number,
  locale?: Locale
): Promise<NewsPicks> => {
  const { monday } = parseWeekParams(new URLSearchParams(), now)
  const season = getAnimeSeason(new Date(now))
  const [episodes, chapters, music] = await Promise.all([
    calendarService.getWeek(monday).catch(() => []),
    mangaCalendarService
      .getChapters(monday, addDays(monday, 6))
      .catch(() => []),
    musicLandingService
      .getLanding(season.name.toLowerCase(), season.year)
      .catch(() => null),
  ])
  return buildNewsPicks({
    today: new Date(now).toISOString().slice(0, 10),
    episodes,
    chapters,
    songs: music?.openings ?? [],
    locale,
  })
}
