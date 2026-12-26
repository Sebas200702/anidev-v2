/**
 * The chapters of one week of the calendar.
 *
 * @module domains/manga/services/manga-calendar/service
 */
import { mangaCalendarCache } from '@manga/cache/manga-calendar'
import { mangaCalendarRepository } from '@manga/repositories/manga-calendar'
import type { CalendarChapter } from '@manga/types'
import { buildMediaUrl } from '@media/mappers/media-url'

export const mangaCalendarService = {
  /**
   * @param from - First date, `YYYY-MM-DD`
   * @param to - Last date, `YYYY-MM-DD`
   * @throws {InfraError} On database failure
   */
  async getChapters(from: string, to: string): Promise<CalendarChapter[]> {
    return mangaCalendarCache.wrap(`${from}-${to}`, async () => {
      const rows = await mangaCalendarRepository.findPublished(from, to)
      return rows.map((row) => ({
        ...row,
        genres: (row.genres ?? []).slice(0, 2),
        posterUrl: buildMediaUrl({
          entity: 'manga',
          entity_id: row.malId,
          type: 'poster',
          size: 'large',
          source: 'myanimelist',
        }),
      }))
    })
  },
}
