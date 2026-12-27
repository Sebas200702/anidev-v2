/**
 * Queue-overflow fallback and background cache writes of the optimize pipelines.
 *
 * @module domains/media/services/optimize-media/degrade
 */
import { logger } from '@utils/logger-util'
import {
  MAX_DEGRADED_ORIGINAL_BYTES,
  SMALL_IMAGE_MAX_WIDTH,
} from '@media/constants'
import {
  isOptimizationBacklogFull,
  isOptimizationQueueFull,
} from '@media/utils/image/concurrency-limit'
import { sniffImageMime } from '@media/utils/image/sniff-mime'
import type { OptimizedMedia } from '@media/types/media-types'

/**
 * Serves the original bytes instead of queueing for Sharp.
 *
 * @remarks Applies only while the optimization queue is full and the original
 * is a recognised image of at most {@link MAX_DEGRADED_ORIGINAL_BYTES}.
 * Tiny widths (at most {@link SMALL_IMAGE_MAX_WIDTH}) never degrade: their
 * resize is cheap and runs on its own lane, and the original would be orders
 * of magnitude larger than the result.
 * @param buffer - Original upstream bytes
 * @param width - Requested output width, when resized
 * @returns The unoptimized result flagged `isDegraded`, or `undefined` when
 * the normal queued path should run
 */
export const degradeIfQueueFull = (
  buffer: Buffer,
  width?: number
): OptimizedMedia | undefined => {
  if (width && width > 0 && width <= SMALL_IMAGE_MAX_WIDTH) return undefined
  if (!isOptimizationQueueFull()) return undefined
  if (buffer.length > MAX_DEGRADED_ORIGINAL_BYTES) return undefined
  const mimeType = sniffImageMime(buffer)
  if (!mimeType) return undefined
  logger.warn(
    { bytes: buffer.length, mimeType, width, route: 'media' },
    'Media optimization queue full; serving original bytes'
  )
  return { buffer, mimeType, isDegraded: true }
}

/** Whether a resize of `width` must be refused rather than queued. */
export const isBacklogFull = (width?: number): boolean =>
  isOptimizationBacklogFull(width)

/** Whether a result must stay out of every cache. */
export const isUncacheable = (media: OptimizedMedia): boolean =>
  Boolean(media.isPlaceholder || media.isDegraded || media.isGone)

/**
 * Starts a cache write without making the response wait for it.
 *
 * @param write - Cache write; its failure is logged, never thrown
 */
export const writeInBackground = (
  write: () => Promise<unknown> | undefined
): void => {
  void Promise.resolve()
    .then(write)
    .catch((err: unknown) => {
      logger.warn({ err }, 'Background media cache write failed')
    })
}
