/**
 * Moves an anime in the user's list when an episode is completed.
 *
 * @module domains/user/services/watch-progress/move-in-list
 * @remarks
 * Only for users who chose "Move them as I watch". The rules live in one
 * atomic statement of the repository: a title that is absent, planned, on hold
 * or watching advances, the last episode completes it, `completed` and
 * `dropped` stay. A failure is logged and never fails the progress save.
 */
import { userListRepository } from '@user/repositories/user-list'
import { watchProgressRepository } from '@user/repositories/watch-progress'
import { logger } from '@utils/logger-util'

export const moveInList = async (
  userId: string,
  animeId: number,
  episodeNumber: number
): Promise<void> => {
  try {
    const total = await watchProgressRepository.findEpisodeCount(animeId)
    await userListRepository.advanceFromProgress(
      userId,
      animeId,
      episodeNumber,
      total
    )
  } catch (error) {
    logger.warn({ err: error, animeId }, 'Could not move the title in the list')
  }
}
