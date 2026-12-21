/**
 * WebP encoder tuning (quality offsets and effort) for the optimizer.
 *
 * @module domains/media/utils/image/webp-encoder
 */

/**
 * Widest output (px) that keeps the requested WebP quality.
 *
 * @remarks
 * Thumbnails and character posters lose chroma and contrast first when the
 * quality drops, while saving only a few KB, so they are never lowered.
 */
export const WEBP_FULL_QUALITY_MAX_WIDTH = 480

/** Quality points shaved off large (or unresized) outputs. */
const WEBP_LARGE_QUALITY_OFFSET = 4

/**
 * libwebp encoder effort. Measured on 23 real originals: effort 5 saves ~4%
 * bytes at ~1.1x the CPU of effort 3 (effort 6 costs 2.3x for ~2% more).
 */
const WEBP_EFFORT = 5

/**
 * Builds the sharp WebP encoder options for a requested quality and width.
 *
 * @param quality - Requested quality (1-100)
 * @param width - Requested output width, when resized
 * @returns Encoder options, quality at least 1
 */
export const webpEncoderOptions = (
  quality: number,
  width?: number
): { quality: number; effort: number } => {
  const isSmall = !!width && width > 0 && width <= WEBP_FULL_QUALITY_MAX_WIDTH
  return {
    quality: isSmall
      ? Math.max(1, quality)
      : Math.max(1, quality - WEBP_LARGE_QUALITY_OFFSET),
    effort: WEBP_EFFORT,
  }
}
