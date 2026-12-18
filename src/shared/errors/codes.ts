/**
 * Canonical application error codes shared across domains, HTTP layers, and client contracts.
 *
 * @module shared/errors/codes
 * @remarks
 * Codes are stable string literals used on {@link BaseError.code}, in JSON error bodies, and for
 * client-side branching. HTTP status is determined by error **class** and code subsets in
 * {@link mapErrorToHttp}, not by encoding status into the code string.
 *
 * @see {@link ErrorCode} — union type of all code values
 * @see {@link mapErrorToHttp} — which codes map to 404 vs 401 vs 500
 */

/** Stable string identifiers for application errors. */
export const ErrorCodes = {
  /** Anime entity does not exist — maps to HTTP 404 via {@link DomainError}. */
  ANIME_NOT_FOUND: 'ANIME_NOT_FOUND',
  /** Anime id failed validation (type, range) — maps to HTTP 400. */
  ANIME_INVALID_ID: 'ANIME_INVALID_ID',
  /** Episode number does not exist for an existing anime — HTTP 404. */
  EPISODE_NOT_FOUND: 'EPISODE_NOT_FOUND',

  /** Printed-media (manga) id does not exist — HTTP 404. */
  MANGA_NOT_FOUND: 'MANGA_NOT_FOUND',

  /** Producer (studio, licensor, magazine) id does not exist — HTTP 404. */
  PRODUCER_NOT_FOUND: 'PRODUCER_NOT_FOUND',

  /** Character id does not exist (or still has a provisional name) — HTTP 404. */
  CHARACTER_NOT_FOUND: 'CHARACTER_NOT_FOUND',
  /** Person (staff, voice actor, author) id does not exist — HTTP 404. */
  PERSON_NOT_FOUND: 'PERSON_NOT_FOUND',

  /** Sitemap segment or page does not exist — HTTP 404. */
  SITEMAP_NOT_FOUND: 'SITEMAP_NOT_FOUND',

  /** Music entity does not exist — HTTP 404. */
  MUSIC_NOT_FOUND: 'MUSIC_NOT_FOUND',
  /** Music id failed validation — HTTP 400. */
  MUSIC_INVALID_ID: 'MUSIC_INVALID_ID',

  /** User watch-state row not found — HTTP 404. */
  WATCH_STATE_NOT_FOUND: 'WATCH_STATE_NOT_FOUND',

  /** User collection not found — HTTP 404. */
  COLLECTION_NOT_FOUND: 'COLLECTION_NOT_FOUND',

  /** Request lacks authentication — HTTP 401. */
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  /** Token present but invalid — HTTP 401. */
  AUTH_INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
  /** Session expired — HTTP 401. */
  AUTH_SESSION_EXPIRED: 'AUTH_SESSION_EXPIRED',
  /** Authenticated but not allowed — HTTP 403. */
  AUTH_FORBIDDEN: 'AUTH_FORBIDDEN',
  /** Sign-in provider is not configured on this deployment — HTTP 404. */
  PROVIDER_NOT_CONFIGURED: 'PROVIDER_NOT_CONFIGURED',
  /** List import: the provider user is unknown or their list is private — HTTP 404. */
  IMPORT_USER_NOT_FOUND: 'IMPORT_USER_NOT_FOUND',
  /** Social sign-in email already has a password account; link instead — HTTP 409. */
  ACCOUNT_EXISTS_USE_PASSWORD: 'ACCOUNT_EXISTS_USE_PASSWORD',

  /** New password is short or easy to guess — HTTP 400. */
  PASSWORD_TOO_WEAK: 'PASSWORD_TOO_WEAK',
  /** New password appears in a known data breach — HTTP 400. */
  PASSWORD_BREACHED: 'PASSWORD_BREACHED',
  /** Current password typed to change it is wrong — HTTP 400. */
  PASSWORD_INCORRECT: 'PASSWORD_INCORRECT',
  /** The session is too old for this change; sign in again — HTTP 409. */
  SESSION_NOT_FRESH: 'SESSION_NOT_FRESH',
  /** The only way left to sign in cannot be removed — HTTP 409. */
  LAST_SIGN_IN_METHOD: 'LAST_SIGN_IN_METHOD',
  /** Email delivery is not configured on this deployment — HTTP 404. */
  EMAIL_NOT_CONFIGURED: 'EMAIL_NOT_CONFIGURED',
  /** Email verification code does not match — HTTP 400. */
  VERIFICATION_CODE_INVALID: 'VERIFICATION_CODE_INVALID',
  /** Verification code expired or used up its attempts — HTTP 400. */
  VERIFICATION_CODE_EXPIRED: 'VERIFICATION_CODE_EXPIRED',

  /** Zod or manual request validation failed — HTTP 400. */
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  /** Requested byte range cannot be served — HTTP 416. */
  RANGE_NOT_SATISFIABLE: 'RANGE_NOT_SATISFIABLE',
  /** Uploaded file is not an accepted image format — HTTP 415. */
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  /** Object storage is not configured on this deployment — HTTP 404. */
  STORAGE_NOT_CONFIGURED: 'STORAGE_NOT_CONFIGURED',
  /** Request body exceeded the allowed size — HTTP 413. */
  REQUEST_TOO_LARGE: 'REQUEST_TOO_LARGE',
  /** Too many requests — HTTP 429 with Retry-After. */
  RATE_LIMITED: 'RATE_LIMITED',

  /** Database operation failed — HTTP 500, Sentry. */
  DB_ERROR: 'DB_ERROR',
  /** Cache layer failure — HTTP 500, Sentry. */
  CACHE_ERROR: 'CACHE_ERROR',
  /** Object storage (S3-compatible) operation failed — HTTP 503, Sentry. */
  STORAGE_ERROR: 'STORAGE_ERROR',
  /** Upstream external API failure — HTTP 500, Sentry. */
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',

  /** Handler output failed its response schema — HTTP 500, Sentry. */
  RESPONSE_VALIDATION_ERROR: 'RESPONSE_VALIDATION_ERROR',

  /** User profile/account not found — HTTP 404. */
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  /** User id failed validation — HTTP 400. */
  USER_INVALID_ID: 'USER_INVALID_ID',
  /** User not authorized for resource — HTTP 400 (domain) unless wrapped as {@link AuthError}. */
  USER_UNAUTHORIZED: 'USER_UNAUTHORIZED',
  /** User profile already exists for the actor — HTTP 409. */
  USER_PROFILE_CONFLICT: 'USER_PROFILE_CONFLICT',

  /** Playlist missing or owned by another user — HTTP 404 (existence is never leaked). */
  PLAYLIST_NOT_FOUND: 'PLAYLIST_NOT_FOUND',
  /** Track is not in the playlist — HTTP 404. */
  PLAYLIST_TRACK_NOT_FOUND: 'PLAYLIST_TRACK_NOT_FOUND',
  /** Playlist cap (per user) or track cap (per playlist) reached — HTTP 409. */
  PLAYLIST_LIMIT_EXCEEDED: 'PLAYLIST_LIMIT_EXCEEDED',
  /** Track already in the playlist — HTTP 409. */
  PLAYLIST_TRACK_DUPLICATE: 'PLAYLIST_TRACK_DUPLICATE',
  /** Reorder ids are not a permutation of the playlist tracks — HTTP 400. */
  PLAYLIST_REORDER_INVALID: 'PLAYLIST_REORDER_INVALID',

  /** Party room does not exist (or its code is unknown) — HTTP 404. */
  PARTY_ROOM_NOT_FOUND: 'PARTY_ROOM_NOT_FOUND',
  /** Party room was closed and no longer accepts members — HTTP 409. */
  PARTY_ROOM_CLOSED: 'PARTY_ROOM_CLOSED',
  PARTY_MEMBER_NOT_FOUND: 'PARTY_MEMBER_NOT_FOUND',
  PARTY_STALE_REVISION: 'PARTY_STALE_REVISION',
  PARTY_COMMAND_IN_PROGRESS: 'PARTY_COMMAND_IN_PROGRESS',
  PARTY_QUEUE_INVALID: 'PARTY_QUEUE_INVALID',

  /** Character referenced by anime join table does not exist — HTTP 400. */
  ANIME_CHARACTER_NOT_FOUND: 'ANIME_CHARACTER_NOT_FOUND',

  /** Unclassified failure — HTTP 500, Sentry. */
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  /** Media asset not found for entity — HTTP 404 when thrown as {@link DomainError}. */
  MEDIA_NOT_FOUND: 'MEDIA_NOT_FOUND',
  /** Semantic media path invalid or unsupported — HTTP 400 / 500 depending on error class. */
  INVALID_IMAGE_PATH: 'INVALID_IMAGE_PATH',

  /** Stream signature missing, tampered, or the signed URL expired — HTTP 401 via {@link DomainError}. */
  SIGNATURE_INVALID: 'SIGNATURE_INVALID',
  /** Streaming not configured on this deployment (no signing secret) — HTTP 404. */
  STREAM_NOT_CONFIGURED: 'STREAM_NOT_CONFIGURED',
  /** No cached source for the signed source ref — HTTP 404. */
  STREAM_SOURCE_NOT_FOUND: 'STREAM_SOURCE_NOT_FOUND',
  /** Upstream subtitle file answered 4xx (gone or forbidden); retrying cannot help — HTTP 404. */
  STREAM_SUBTITLE_UNAVAILABLE: 'STREAM_SUBTITLE_UNAVAILABLE',
  /** Sealed stream payload is corrupt or not an absolute http(s) URL — HTTP 400. */
  STREAM_SOURCE_INVALID: 'STREAM_SOURCE_INVALID',
  /** Upstream host is not in the streaming allow-list (SSRF guard) — HTTP 400. */
  STREAM_HOST_NOT_ALLOWED: 'STREAM_HOST_NOT_ALLOWED',
  /** Upstream stream fetch failed after the s1→s2 fallback — HTTP 503 via {@link InfraError}. */
  STREAM_UPSTREAM_ERROR: 'STREAM_UPSTREAM_ERROR',
  /** `MIRURO_SEAL_KEY` is malformed — HTTP 503 via {@link InfraError} (env validates the shape at import). */
  STREAM_SEAL_KEY_INVALID: 'STREAM_SEAL_KEY_INVALID',
} as const

/**
 * Union of all string literal values in {@link ErrorCodes}.
 *
 * @remarks
 * Use as the type for `code` fields on errors and API contracts so new codes are added in one place.
 */
export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]
