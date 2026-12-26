/**
 * Error codes for the catalog, user and media core of the application.
 *
 * @module shared/errors/codes-core
 */

export const CORE_ERROR_CODES = {
  /** Anime entity does not exist — maps to HTTP 404 via {@link DomainError}. */
  ANIME_NOT_FOUND: 'ANIME_NOT_FOUND',
  /** Anime id failed validation (type, range) — maps to HTTP 400. */
  ANIME_INVALID_ID: 'ANIME_INVALID_ID',
  /** Episode number does not exist for an existing anime — HTTP 404. */
  EPISODE_NOT_FOUND: 'EPISODE_NOT_FOUND',
  /** Episode has not aired, so it cannot be played — HTTP 403. */
  EPISODE_NOT_AIRED: 'EPISODE_NOT_AIRED',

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
} as const
