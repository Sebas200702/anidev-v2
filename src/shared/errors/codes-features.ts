/**
 * Error codes for playlists, party rooms, media and streaming.
 *
 * @module shared/errors/codes-features
 */

export const FEATURE_ERROR_CODES = {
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
  PARTY_ASK_GONE: 'PARTY_ASK_GONE',
  PARTY_NOTHING_TO_PLAY: 'PARTY_NOTHING_TO_PLAY',
  /** The user already owns the maximum of active party rooms — HTTP 409. */
  PARTY_ROOM_LIMIT_EXCEEDED: 'PARTY_ROOM_LIMIT_EXCEEDED',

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
