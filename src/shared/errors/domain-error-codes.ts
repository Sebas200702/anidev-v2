/**
 * Domain error code groups, keyed by the HTTP status they map to.
 *
 * @module shared/errors/domain-error-codes
 * @remarks Consumed by {@link mapDomainErrorToHttp}.
 */
import { type ErrorCode, ErrorCodes } from '@shared/errors/codes'

/**
 * Domain error codes that map to **404 Not Found**.
 *
 * @remarks
 * Any other {@link DomainError} code maps to **400 Bad Request** and is logged at `error` severity.
 *
 * @internal
 */
export const NOT_FOUND_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.ANIME_NOT_FOUND,
  ErrorCodes.MANGA_NOT_FOUND,
  ErrorCodes.PRODUCER_NOT_FOUND,
  ErrorCodes.SITEMAP_NOT_FOUND,
  ErrorCodes.CHARACTER_NOT_FOUND,
  ErrorCodes.PERSON_NOT_FOUND,
  ErrorCodes.PROVIDER_NOT_CONFIGURED,
  ErrorCodes.IMPORT_USER_NOT_FOUND,
  ErrorCodes.EPISODE_NOT_FOUND,
  ErrorCodes.MUSIC_NOT_FOUND,
  ErrorCodes.WATCH_STATE_NOT_FOUND,
  ErrorCodes.COLLECTION_NOT_FOUND,
  ErrorCodes.USER_NOT_FOUND,
  ErrorCodes.MEDIA_NOT_FOUND,
  ErrorCodes.STORAGE_NOT_CONFIGURED,
  ErrorCodes.EMAIL_NOT_CONFIGURED,
  ErrorCodes.STREAM_NOT_CONFIGURED,
  ErrorCodes.STREAM_SOURCE_NOT_FOUND,
  ErrorCodes.STREAM_SUBTITLE_UNAVAILABLE,
  ErrorCodes.PLAYLIST_NOT_FOUND,
  ErrorCodes.PLAYLIST_TRACK_NOT_FOUND,
  ErrorCodes.PARTY_ROOM_NOT_FOUND,
  ErrorCodes.PARTY_MEMBER_NOT_FOUND,
  ErrorCodes.PARTY_NOTHING_TO_PLAY,
])

/**
 * Domain error codes that map to **403 Forbidden**.
 *
 * @internal
 */
export const FORBIDDEN_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.EPISODE_NOT_AIRED,
])

/**
 * Domain error codes that map to **401 Unauthorized**.
 *
 * @remarks
 * Streaming signatures ride in the URL instead of a session, so a missing,
 * tampered, or expired `/api/stream` signature is an authorization failure
 * raised as a {@link DomainError}. Any other {@link DomainError} code maps to
 * **400 Bad Request**.
 *
 * @internal
 */
export const UNAUTHORIZED_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.SIGNATURE_INVALID,
])

/**
 * Domain error codes that map to **409 Conflict**.
 *
 * @remarks
 * Any other {@link DomainError} code maps to **400 Bad Request**.
 *
 * @internal
 */
export const CONFLICT_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.USER_PROFILE_CONFLICT,
  ErrorCodes.ACCOUNT_EXISTS_USE_PASSWORD,
  ErrorCodes.LAST_SIGN_IN_METHOD,
  ErrorCodes.SESSION_NOT_FRESH,
  ErrorCodes.PLAYLIST_LIMIT_EXCEEDED,
  ErrorCodes.PLAYLIST_TRACK_DUPLICATE,
  ErrorCodes.PARTY_ROOM_CLOSED,
  ErrorCodes.PARTY_STALE_REVISION,
  ErrorCodes.PARTY_COMMAND_IN_PROGRESS,
  ErrorCodes.PARTY_QUEUE_INVALID,
  ErrorCodes.PARTY_ASK_GONE,
  ErrorCodes.PARTY_ROOM_LIMIT_EXCEEDED,
])

/**
 * Domain error codes that map to **413 Content Too Large**.
 *
 * @internal
 */
export const PAYLOAD_TOO_LARGE_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.REQUEST_TOO_LARGE,
])

/**
 * Domain error codes that map to **415 Unsupported Media Type**.
 *
 * @internal
 */
export const UNSUPPORTED_MEDIA_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.UNSUPPORTED_MEDIA_TYPE,
])

/**
 * Domain error codes that map to **416 Range Not Satisfiable**.
 *
 * @internal
 */
export const RANGE_NOT_SATISFIABLE_DOMAIN_CODES = new Set<ErrorCode>([
  ErrorCodes.RANGE_NOT_SATISFIABLE,
])
