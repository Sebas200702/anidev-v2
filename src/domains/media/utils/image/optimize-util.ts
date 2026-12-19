/**
 * Image buffer optimization using Sharp — resize, re-encode, and guardrails for size and pixels.
 *
 * @module domains/media/utils/image/optimize-util
 * @remarks
 * Used by the media proxy pipeline to serve WebP derivatives. Enforces hard limits before Sharp
 * decodes untrusted upstream images.
 *
 * @see {@link optimizeImageBuffer}
 * @see {@link normalizeOptimizeOptions}
 */

import { mediaServiceConfig } from '@media/config'
import { OPTIMIZE_WIDTH_BUCKETS, SMALL_IMAGE_MAX_WIDTH } from '@media/constants'
import { runOptimization, runSmallOptimization } from './concurrency-limit'
import { sharp } from '@media/utils/sharp'
import type { OptimizeOptions } from './optimize-util-types'

export type {
  ImageFormat,
  ImageSource,
  OptimizeOptions,
} from './optimize-util-types'

/** Maximum input buffer size (10 MiB) before {@link ImageTooLargeError} is thrown. */
const MAX_SIZE_BYTES = 10 * 1024 * 1024
/** Maximum input pixel count passed to Sharp `limitInputPixels`. */
const MAX_PIXELS = 40_000_000

/**
 * Thrown when an input image exceeds the configured byte-size limit.
 *
 * @remarks
 * Not a {@link BaseError} subclass — callers should catch and map to HTTP 413/400 as appropriate.
 */
export class ImageTooLargeError extends Error {
  /** Maximum allowed input size in bytes (same value passed to the constructor). */
  maxBytes: number

  /**
   * @param maxBytes - Maximum allowed input size in bytes
   */
  constructor(maxBytes: number) {
    super('Image too large')
    this.name = 'ImageTooLargeError'
    this.maxBytes = maxBytes
  }
}

/**
 * Thrown when an empty image buffer reaches the optimizer.
 *
 * @remarks
 * Signals invalid upstream input before Sharp decodes. Callers should map to a
 * 400/404 response as appropriate.
 */
export class EmptyImageError extends Error {
  constructor() {
    super('Empty buffer')
    this.name = 'EmptyImageError'
  }
}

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
/**
 * Resizes and re-encodes an image buffer using Sharp.
 *
 * @param buffer - Raw image bytes from fetch or disk
 * @param options - Optional `width`, `quality` (default 50), and `format` (default `'webp'`)
 * @returns Optimized buffer and resulting MIME type (always `image/webp`)
 * @throws {EmptyImageError} When `buffer` is empty or missing
 * @throws {ImageTooLargeError} When `buffer.length` exceeds 10 MiB
 * @throws Sharp decode errors for corrupt images (propagated from Sharp)
 *
 * @remarks
 * **Algorithm**
 * 1. Reject empty buffers.
 * 2. Reject buffers over `MAX_SIZE_BYTES`.
 * 3. Create Sharp pipeline with `limitInputPixels` and `sequentialRead`.
 * 4. Optionally resize to `width` with `withoutEnlargement: true` (never upscale).
 * 5. Encode to `format` with `quality` and `effort: 3`.
 * Steps 3–5 run through {@link runOptimization}, which queues work beyond the
 * concurrency cap instead of running it all at once.
 *
 * @example
 * ```typescript
 * const { buffer, mimeType } = await optimizeImageBuffer(raw, { width: 400, format: 'webp' })
 * // mimeType === 'image/webp'
 * ```
 */
export const optimizeImageBuffer = async (
  buffer: Buffer,
  { width, quality = 50 }: OptimizeOptions = {}
): Promise<{ buffer: Buffer; mimeType: string }> => {
  if (!buffer || buffer.length === 0) {
    throw new EmptyImageError()
  }

  if (buffer.length > MAX_SIZE_BYTES) {
    throw new ImageTooLargeError(MAX_SIZE_BYTES)
  }

  const lane =
    width && width > 0 && width <= SMALL_IMAGE_MAX_WIDTH
      ? runSmallOptimization
      : runOptimization
  const optimizedBuffer = await lane(() => {
    let sharpInstance = sharp(buffer, {
      limitInputPixels: MAX_PIXELS,
      sequentialRead: true,
    })

    if (width && width > 0) {
      sharpInstance = sharpInstance.resize({
        width,
        withoutEnlargement: true,
      })
    }

    return sharpInstance.webp(webpEncoderOptions(quality, width)).toBuffer()
  })

  return { buffer: optimizedBuffer, mimeType: 'image/webp' }
}

/**
 * Rounds a requested width up to the next {@link OPTIMIZE_WIDTH_BUCKETS} entry.
 *
 * @param width - Requested width in pixels, if any
 * @returns The bucketed width; `undefined`/non-positive pass through, widths
 * beyond the largest bucket are kept as is
 */
export const snapWidth = (width?: number): number | undefined => {
  if (!width || width <= 0) return width
  return OPTIMIZE_WIDTH_BUCKETS.find((bucket) => bucket >= width) ?? width
}

/**
 * Applies service defaults to partial optimization options from route query or config.
 *
 * @param options - Partial options from callers (may omit quality/format)
 * @returns New object with `quality` and `format` filled from {@link mediaServiceConfig} when absent
 *
 * @remarks
 * Does not mutate the input object. `width` and `source` pass through unchanged when provided.
 *
 * @see {@link optimizeImageBuffer}
 */
export const normalizeOptimizeOptions = (
  options: OptimizeOptions = {}
): OptimizeOptions => ({
  width: snapWidth(options.width),
  quality: options.quality ?? mediaServiceConfig.defaultQuality,
  format: options.format ?? mediaServiceConfig.defaultFormat,
  source: options.source,
  surface: options.surface,
})
