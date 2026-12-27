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
import { EmptyImageError, ImageTooLargeError } from './image-errors'
import type { OptimizeOptions } from './optimize-util-types'
import { webpEncoderOptions } from './webp-encoder'

export { EmptyImageError, ImageTooLargeError, webpEncoderOptions }
export { WEBP_FULL_QUALITY_MAX_WIDTH } from './webp-encoder'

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
  asset: options.asset,
  pin: options.pin,
})
