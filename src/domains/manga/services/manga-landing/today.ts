/**
 * The chapters of the days around today, from the calendar.
 *
 * @module domains/manga/services/manga-landing/today
 * @remarks
 * A chapter has a date and no hour. A viewer's date is within a day of the UTC
 * one and the page is edge cached, so the list also holds the neighbouring
 * dates and the browser picks the viewer's.
 */
import { mangaLandingRepository } from '@manga/repositories/manga-landing'
import { mangaCalendarService } from '@manga/services/manga-calendar'
import type { TodayChapter } from '@manga/types'
import { todayChaptersCache } from './today-cache'

/** Cards kept per date. */
const PER_DATE = 12

const DAY_MS = 86_400_000

const dateOf = (at: number) => new Date(at).toISOString().slice(0, 10)

const load = async (now: number): Promise<TodayChapter[]> => {
  const published = await mangaCalendarService.getChapters(
    dateOf(now - 2 * DAY_MS),
    dateOf(now + DAY_MS)
  )
  const byDate = Map.groupBy(published, (chapter) => chapter.date)
  const kept = [...byDate.keys()]
    .sort((a, b) => b.localeCompare(a))
    .flatMap((date) => (byDate.get(date) ?? []).slice(0, PER_DATE))
  const rows = await mangaLandingRepository.findChapterNumbers(kept)
  const numbers = new Map(
    rows.map((row) => [`${row.malId}:${row.date}`, Number(row.number)])
  )

  return kept.map(({ malId, title, date, dayTotal, magazine, posterUrl }) => ({
    malId,
    title,
    date,
    dayTotal,
    chapter: numbers.get(`${malId}:${date}`) ?? null,
    magazine,
    imageUrl: posterUrl,
  }))
}

/**
 * @param now - Moment of the render, epoch ms
 * @throws {InfraError} On database or cache failure
 */
export const loadTodayChapters = (now: number): Promise<TodayChapter[]> =>
  todayChaptersCache.wrap(dateOf(now), () => load(now))
