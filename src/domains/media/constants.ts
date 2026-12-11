/**
 * Constants for the media domain.
 *
 * @module domains/media/constants
 */
import { MediaSize } from '@media/types/media-types'

/**
 * `episode_media.media_type` for episode thumbnails.
 *
 * @remarks
 * Episode media types are free text. Thumbnails are images, so `/media`
 * serves them through the optimize pipeline (placeholder fallback) instead of
 * the raw stream proxy used for episode video. The ingestion pipeline must
 * write thumbnails under this value.
 *
 * @see {@link isStreamedMedia}
 */
export const EPISODE_THUMBNAIL_MEDIA_TYPE = 'thumbnail'

/**
 * Music media type resolved on demand by the song cover service (iTunes /
 * Spotify art), not stored in `music_media`.
 */
export const MUSIC_COVER_MEDIA_TYPE = 'cover'

/**
 * The one media type of the `studio` entity: a producer's logo. Magazines
 * are producers too, so their logos share the path.
 */
export const PRODUCER_LOGO_MEDIA_TYPE = 'logo'

/** Media types of streamed entities that are still served as images. */
export const STREAMED_ENTITY_IMAGE_TYPES = new Set<string>([
  EPISODE_THUMBNAIL_MEDIA_TYPE,
  MUSIC_COVER_MEDIA_TYPE,
])

/** Media types served by the raw music proxy (`audioUrl` / `videoUrl`). */
export const MUSIC_MEDIA_TYPES = new Set<string>(['audio', 'video'])

/**
 * Episode media type backed by `episode_source` rows.
 *
 * @remarks Any other type only reads `episode_media`, so a typo never falls
 * back to streaming sources.
 */
export const EPISODE_STREAM_MEDIA_TYPE = 'video'

/** Cache-Control for placeholder images: short, never `immutable`. */
export const PLACEHOLDER_CACHE_CONTROL = 'public, max-age=300'

/** Cache-Control for resolved, optimized images. */
export const OPTIMIZED_IMAGE_CACHE_CONTROL =
  'public, max-age=31536000, immutable'

/** Upstream handshake timeout in milliseconds (headers only, not the body). */
export const MEDIA_FETCH_HANDSHAKE_TIMEOUT_MS = 8000

/** Maximum length of the `version` / `resolution` query params. */
export const MEDIA_LABEL_MAX_LENGTH = 32

/**
 * Upstream statuses meaning the asset is gone for good, not temporarily down.
 * Object stores (TheTVDB's CDN) answer `403` for a deleted object.
 */
export const MISSING_UPSTREAM_STATUSES: ReadonlySet<number> = new Set([
  403, 404, 410,
])

/** Entity types that use free-form version/resolution segments instead of size/index. */
export const RAW_ENTITIES = new Set(['episode', 'music'])

/** Set of valid {@link MediaSize} enum string values for path parsing. */
export const MEDIA_SIZES: ReadonlySet<MediaSize> = new Set([
  MediaSize.DEFAULT,
  MediaSize.SMALL,
  MediaSize.LARGE,
])

/**
 * Preferred artwork languages (ISO 639-2) for anime media, best first.
 * A language's index is its rank; any other language or NULL ranks last.
 *
 * @see {@link buildLanguageRank}
 */
export const MEDIA_LANGUAGE_PREFERENCE = ['eng', 'jpn'] as const
