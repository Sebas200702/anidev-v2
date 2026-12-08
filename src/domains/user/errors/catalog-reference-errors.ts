/**
 * Not-found errors for catalog rows referenced by user-owned data.
 *
 * @module domains/user/errors/catalog-reference-errors
 * @remarks
 * - **Codes:** `ANIME_NOT_FOUND` / `EPISODE_NOT_FOUND` → HTTP 404.
 * - Raised instead of a `503 DB_ERROR` when a list or progress write points at
 *   an anime or episode that does not exist (or an episode of another anime).
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

export class ReferencedAnimeNotFoundError extends DomainError {
  constructor(animeId: number, cause?: unknown) {
    super(ErrorCodes.ANIME_NOT_FOUND, 'Anime not found', { animeId }, cause)
  }
}

export class ReferencedEpisodeNotFoundError extends DomainError {
  constructor(animeId: number, episodeId: number, cause?: unknown) {
    super(
      ErrorCodes.EPISODE_NOT_FOUND,
      'Episode not found',
      { animeId, episodeId },
      cause
    )
  }
}

export const referencedAnimeNotFound = (animeId: number, cause?: unknown) =>
  new ReferencedAnimeNotFoundError(animeId, cause)

export const referencedEpisodeNotFound = (
  animeId: number,
  episodeId: number,
  cause?: unknown
) => new ReferencedEpisodeNotFoundError(animeId, episodeId, cause)
