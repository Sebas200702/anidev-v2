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
import { cachedQueueAnswer } from './cache'

/** The title that continues another one. */
export interface NextTitle {
  malId: number
  title: string
}

const pick = (row: NextTitle | null): NextTitle | null =>
  row && { malId: row.malId, title: row.title }

export const queueNextService = {
  /** The sequel of `malId`, or `null`. */
  forAnime: (malId: number): Promise<NextTitle | null> =>
    cachedQueueAnswer('queueNext', 'anime', malId, async () =>
      pick(await animeSequelRepository.getDirectSequel(malId))
    ),

  /** The sequel of the manga `malId`, or `null`. */
  forManga: (malId: number): Promise<NextTitle | null> =>
    cachedQueueAnswer('queueNext', 'manga', malId, async () =>
      pick(await mangaSequelRepository.getDirectSequel(malId))
    ),
}
