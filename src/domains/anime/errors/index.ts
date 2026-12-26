/**
 * Public exports for anime domain errors.
 *
 * @module domains/anime/errors
 * @remarks
 * Barrel for validation and not-found errors used by anime services and API
 * routes. Pair with {@link mapErrorToHttp} at the HTTP boundary.
 *
 * @see {@link AnimeInvalidIdError} — HTTP 400
 * @see {@link AnimeNotFoundError} — HTTP 404
 * @see {@link EpisodeNotAiredError} — HTTP 403
 */

export { AnimeInvalidIdError, animeInvalidId } from './anime-invalid-id-error'
export {
  AnimeMediaNotFoundError,
  animeMediaNotFound,
} from './anime-media-not-found-error'
export {
  AnimeMusicNotFoundError,
  animeMusicNotFound,
} from './anime-music-not-found-error'
export { AnimeNotFoundError, animeNotFound } from './anime-not-found-error'
export {
  EpisodeNotAiredError,
  episodeNotAired,
} from './episode-not-aired-error'
export {
  EpisodeNotFoundError,
  episodeNotFound,
} from './episode-not-found-error'
