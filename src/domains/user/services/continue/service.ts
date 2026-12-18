/**
 * The "continue where you left off" list of an account.
 *
 * @module domains/user/services/continue/service
 * @remarks The user id comes from the session, never from the request.
 */
import {
  CONTINUE_LIMIT,
  mapContinueAnime,
  mapContinueManga,
  mergeContinue,
} from '@user/mappers/continue'
import { continueRepository } from '@user/repositories/continue'

export const continueService = {
  /** Latest unfinished episode per anime plus manga in progress, newest first. */
  async list(userId: string, includeAdult = false) {
    const [anime, manga] = await Promise.all([
      continueRepository.findAnime(userId, CONTINUE_LIMIT, includeAdult),
      continueRepository.findManga(userId, CONTINUE_LIMIT, includeAdult),
    ])
    return mergeContinue(
      anime.map(mapContinueAnime),
      manga.map(mapContinueManga)
    )
  },
}
