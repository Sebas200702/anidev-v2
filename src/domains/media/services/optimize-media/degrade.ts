/**
 * Queue-overflow fallback and background cache writes of the optimize pipelines.
 *
 * @module domains/media/services/optimize-media/degrade
 */
import { logger } from '@utils/logger-util'
import { MAX_DEGRADED_ORIGINAL_BYTES } from '@media/constants'
import { isOptimizationQueueFull } from '@media/utils/image/concurrency-limit'
import { sniffImageMime } from '@media/utils/image/sniff-mime'
import type { OptimizedMedia } from '@media/types/media-types'

/**
 * Serves the original bytes instead of queueing for Sharp.
 *
 * @remarks Applies only while the optimization queue is full and the original
 * is a recognised image of at most {@link MAX_DEGRADED_ORIGINAL_BYTES}.
 * @param buffer - Original upstream bytes
 * @returns The unoptimized result flagged `isDegraded`, or `undefined` when
 * the normal queued path should run
 */
export const degradeIfQueueFull = (
  buffer: Buffer
): OptimizedMedia | undefined => {
  if (!isOptimizationQueueFull()) return undefined
  if (buffer.length > MAX_DEGRADED_ORIGINAL_BYTES) return undefined
  const mimeType = sniffImageMime(buffer)
  if (!mimeType) return undefined
  logger.info(
    { bytes: buffer.length, mimeType },
    'Media optimization queue full; serving original bytes'
  )
  return { buffer, mimeType, isDegraded: true }
}

/** Whether a result must stay out of every cache. */
export const isUncacheable = (media: OptimizedMedia): boolean =>
  Boolean(media.isPlaceholder || media.isDegraded)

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
