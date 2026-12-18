/**
 * What plays next when the queue ran out and the viewer chose "Next season".
 *
 * @module domains/user/services/queue-next/service
 * @remarks
 * The answer is the title that continues the one that ended: its direct
 * `Sequel`. It is the same for everybody, so it needs no account. Adult
 * titles never come back. `null` means there is no sequel and the player goes
 * on to something similar instead.
 */
import { animeSequelRepository } from '@anime/repositories/anime-sequel'
import { mangaSequelRepository } from '@manga/repositories/manga-sequel'
import {
  type QueueTitle,
  toAnimeQueueTitle,
  toMangaQueueTitle,
} from './artwork'
import { cachedQueueAnswer } from './cache'

/** The title that continues another one. */
export type NextTitle = QueueTitle

export const queueNextService = {
  /** The sequel of `malId`, or `null`. */
  forAnime: (malId: number): Promise<NextTitle | null> =>
    cachedQueueAnswer('queueNext', 'anime', malId, async () => {
      const row = await animeSequelRepository.getDirectSequel(malId)
      return row && toAnimeQueueTitle(row)
    }),

  /** The sequel of the manga `malId`, or `null`. */
  forManga: (malId: number): Promise<NextTitle | null> =>
    cachedQueueAnswer('queueNext', 'manga', malId, async () => {
      const row = await mangaSequelRepository.getDirectSequel(malId)
      return row && toMangaQueueTitle(row)
    }),
}
