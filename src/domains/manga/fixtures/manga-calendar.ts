/**
 * Sample payload of the manga cards of `/calendar`.
 *
 * @module domains/manga/fixtures/manga-calendar
 */
import type { CalendarChapter } from '@manga/types'

export const mangaCalendarFixture: CalendarChapter[] = [
  {
    malId: 2,
    title: 'Berserk',
    score: 9.47,
    date: '2026-12-25',
    magazine: 'Young Animal',
    genres: ['Action', 'Fantasy'],
    posterUrl: '/media/manga/2/poster/large?source=myanimelist',
  },
]
