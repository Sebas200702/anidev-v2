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

/**
 * Readable title logos on dark surfaces.
 *
 * @remarks
 * Most anime store several clear logos (fanart.tv / TVDB variants), some
 * drawn for light backgrounds. `/media` measures the lightness of the first
 * few and serves a light one when the preferred one is too dark.
 */
export const READABLE_LOGO = {
  /** Media type the pick applies to. */
  mediaType: 'clearlogo',
  /** Variants fetched and measured at most. */
  maxCandidates: 4,
  /** Lightness (0–1) under which the preferred logo counts as dark. */
  minLightness: 0.35,
  /** Lightness gain a variant needs to replace the preferred one. */
  minGain: 0.15,
  /**
   * On a light surface the first variant at most this light is taken. More
   * are compared: most of the stored logos are drawn for dark backgrounds.
   */
  onLight: { maxCandidates: 8, maxLightness: 0.55 },
  /** Width the logo is shrunk to before measuring. */
  sampleWidth: 64,
  /** Cache key tag, so logos cached before the pick are recomputed. */
  cacheTag: 'readable1',
  /** Cache key prefix of the remembered pick (one per logo slot). */
  pickKeyPrefix: 'media:logo-pick',
} as const

/**
 * Highest-resolution background for the preferred slot (index 1).
 *
 * @remarks
 * Anime backgrounds are TVDB fan art, always 16:9 but in two sizes:
 * 1920×1080 or 1280×720 (sampled: 68% / 32%). TVDB's newer paths
 * (`/banners/v4/series/…`, `/banners/series/…`) are always 1920×1080, so
 * one of those is taken as is; otherwise the first few legacy
 * `fanart/original` variants are fetched and the largest one served
 * (1920×1080 for 84% of anime, against 64% for the first variant).
 */
export const LARGEST_BACKDROP = {
  /** Media type the pick applies to. */
  mediaType: 'background',
  /** TVDB paths that always hold 1920×1080 art. */
  fullHdPath: /\/banners\/(?:v4\/)?series\//,
  /** Variants fetched and measured at most. */
  maxCandidates: 4,
  /** Cache key tag, so backgrounds cached before the pick are recomputed. */
  cacheTag: 'largest1',
  /** Cache key prefix of the remembered pick (one per background slot). */
  pickKeyPrefix: 'media:backdrop-pick',
} as const

/**
 * Public folders holding the placeholder assets, in lookup order.
 *
 * @remarks `public/` serves development; `dist/client/` is the standalone
 * build output served in production.
 */
export const PLACEHOLDER_ROOTS = ['public', 'dist/client'] as const

/** Public path of the generic placeholder (its configured URL may be absolute). */
export const GENERIC_PLACEHOLDER_PATH = '/placeholder.webp'

/**
 * libvips threads used per image operation (`sharp.concurrency`).
 *
 * @remarks
 * libvips defaults to one thread per core for every image, so a few
 * concurrent `/media` misses saturate a small shared VPS. One thread per image
 * keeps the CPU bounded; parallelism comes from concurrent requests instead.
 */
export const SHARP_CONCURRENCY = 1

/**
 * Whether libvips keeps its in-memory operation cache (`sharp.cache`).
 *
 * @remarks
 * Disabled: optimized outputs are already cached in Dragonfly, so the libvips
 * cache only duplicates them in process memory (RSS) without extra hits.
 */
export const IS_SHARP_CACHE_ENABLED = false

/**
 * Image optimizations (Sharp decode + encode) allowed to run at once.
 *
 * @remarks
 * Extra cache misses wait in a FIFO queue instead of competing for the CPU,
 * so a gallery of hundreds of images cannot starve the app. Each one still
 * uses {@link SHARP_CONCURRENCY} libvips thread.
 */
export const MAX_CONCURRENT_OPTIMIZATIONS = 4

/**
 * Optimizations allowed to wait for a slot before new cache misses are served
 * unoptimized.
 *
 * @remarks
 * Each job takes ~50-300 ms, so 48 waiting jobs bound the wait to a few
 * seconds on 4 slots: shorter than re-downloading a 0.5-2 MB original on
 * mobile. Past this depth (a cold burst) a miss for a non-tiny width is served
 * the original bytes, `no-store` and never cached.
 */
export const MAX_OPTIMIZATION_QUEUE = 48

/**
 * Widths (px) at or below this are blur-up/thumbnail placeholders: they never
 * degrade to the original and run on their own small lane so a burst of big
 * resizes cannot starve them.
 */
export const SMALL_IMAGE_MAX_WIDTH = 64

/** Resizes to {@link SMALL_IMAGE_MAX_WIDTH} or less allowed at once (own lane). */
export const MAX_CONCURRENT_SMALL_OPTIMIZATIONS = 2

/** Cache-Control for degraded (unoptimized) fallbacks: never stored anywhere. */
export const DEGRADED_CACHE_CONTROL = 'no-store'

/** Largest original (bytes) that may be served unoptimized on queue overflow. */
export const MAX_DEGRADED_ORIGINAL_BYTES = 2 * 1024 * 1024

/**
 * Widths (px) an optimized image is snapped up to.
 *
 * @remarks
 * Arbitrary `w` values each create a distinct cached variant and a fresh
 * Sharp run. Rounding up to the next bucket (the same set the client uses
 * for `srcset`, plus the 16 px blur-up and a few small sizes) bounds the
 * number of variants per image. Widths above the last bucket are kept.
 */
export const OPTIMIZE_WIDTH_BUCKETS = [
  16, 32, 64, 96, 160, 240, 320, 480, 640, 960, 1280, 1440, 1920, 2048,
] as const

/**
 * Age (ms) after which an orphan in the disk cache directory is reclaimed.
 *
 * @remarks
 * Applies to `.tmp` files (a write that crashed before its `rename`) and
 * `.meta` sidecars without a bytes file. The grace period keeps in-flight
 * writes, including those of another container sharing the volume, safe.
 */
export const DISK_ORPHAN_MAX_AGE_MS = 10 * 60 * 1000

/**
 * How long (ms) disk cache writes are skipped after the directory proved
 * unwritable (EACCES, EROFS, ENOENT, ...), so a broken `MEDIA_CACHE_DIR`
 * neither retries mkdir/readdir nor logs on every miss.
 */
export const DISK_WRITE_BACKOFF_MS = 60 * 1000
