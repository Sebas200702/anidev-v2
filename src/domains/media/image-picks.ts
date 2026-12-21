/**
 * Image-pick tuning for `/media`: readable logos and largest backdrops.
 * Re-exported from `./constants`.
 *
 * @module domains/media/image-picks
 */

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
