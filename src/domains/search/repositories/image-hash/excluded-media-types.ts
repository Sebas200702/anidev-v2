/**
 * Catalog media types skipped by perceptual (pHash/dHash) matching: icons and
 * transparent logos are low-information and produced wrong-anime hits in
 * calibration. Exact lookups (SHA-256, source URL) still return them.
 *
 * @module domains/search/repositories/image-hash/excluded-media-types
 */
export const PERCEPTUAL_EXCLUDED_MEDIA_TYPES = [
  'icon',
  'clearart',
  'clearlogo',
] as const
