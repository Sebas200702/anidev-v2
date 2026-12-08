/**
 * Resolves the signed-in user's list entry and progress for one anime.
 *
 * @module domains/user/utils/anime-list-state/util
 */
import { userListService } from '@user/services/user-list'
import { watchProgressService } from '@user/services/watch-progress'
import { userListStatusSchema } from '@user/schemas/user-list-schema'
import { logger } from '@utils/logger-util'
import type { AnimeListState } from './types'

/**
 * Loads the list entry and completed-episode count for `malId`.
 *
 * @param userId - Session user id, or `undefined` for anonymous visitors
 * @param malId - MyAnimeList id (`user_anime_list.anime_id`)
 * @returns The list state; anonymous visitors never query the database
 *
 * @remarks
 * Best effort: the detail page must render even when the user tables are
 * unreachable, so a failure is logged and reported as "not in a list".
 */
export const getAnimeListState = async (
  userId: string | undefined,
  malId: number
): Promise<AnimeListState> => {
  if (!userId)
    return { isAuthenticated: false, entry: null, watchedEpisodes: 0 }

  try {
    const [entries, progress] = await Promise.all([
      userListService.list(userId),
      watchProgressService.list(userId, malId),
    ])
    const match = entries.find(({ animeId }) => animeId === malId)
    const status = userListStatusSchema.safeParse(match?.status)
    return {
      isAuthenticated: true,
      entry:
        match && status.success
          ? {
              status: status.data,
              isFavorite: match.isFavorite,
              score: match.score,
            }
          : null,
      watchedEpisodes: progress.filter(({ completed }) => completed).length,
    }
  } catch (err) {
    logger.warn({ err, malId }, 'anime list state unavailable')
    return { isAuthenticated: true, entry: null, watchedEpisodes: 0 }
  }
}
