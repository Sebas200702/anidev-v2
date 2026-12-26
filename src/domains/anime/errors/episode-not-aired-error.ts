/**
 * Domain error raised when an episode's playback is asked before it airs.
 *
 * @module domains/anime/errors/episode-not-aired-error
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/**
 * Error thrown when an unreleased episode is asked to play.
 *
 * @remarks
 * - **Code:** `EPISODE_NOT_AIRED`
 * - **Details:** `{ malId: number, number: number }`
 * - **HTTP:** 403
 */
export class EpisodeNotAiredError extends DomainError {
  constructor(malId: number, number: number) {
    super(ErrorCodes.EPISODE_NOT_AIRED, 'Episode has not aired yet', {
      malId,
      number,
    })
  }
}

/** Factory for {@link EpisodeNotAiredError}. */
export const episodeNotAired = (malId: number, number: number) =>
  new EpisodeNotAiredError(malId, number)
