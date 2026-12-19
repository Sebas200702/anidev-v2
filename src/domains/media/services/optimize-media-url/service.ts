/**
 * @module domains/media/services/optimize-media-url/service
 * @remarks Optimizes a direct image URL with read-through caching, bypassing semantic-path
 * resolution. Used for already-known absolute image URLs.
 */
import { withCache } from '@lib/cache'
import { singleFlight } from '@lib/cache/single-flight'
import { normalizeImageUrl } from '@media/utils/image/normalize-image-url-util'
import {
  normalizeOptimizeOptions,
  type OptimizeOptions,
} from '@media/utils/image/optimize-util'
import { mediaCache } from '@media/cache/media-cache'
import { optimizeMediaImageBuffer } from '@media/services/image-optimizer'
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import {
  degradeIfQueueFull,
  isUncacheable,
  writeInBackground,
} from '@media/services/optimize-media/degrade'
import type { OptimizedMedia } from '@media/types/media-types'

/**
 * Optimizes a direct image URL with caching.
 *
 * @remarks Normalizes the URL via {@link normalizeImageUrl} before fetch and cache key
 * construction. Uses {@link mediaCache.keyFromUrl} for deterministic URL-based keys.
 * @param imageUrl - Absolute source image URL
 * @param options - Optimization options
 * @returns Optimized image buffer and MIME type
 * @throws {InfraError} When fetching or optimization fails
 * @see {@link optimizeMedia} for semantic path optimization
 * @example
 * ```typescript
 * const optimized = await optimizeMediaByUrl(
 *   'https://cdn.myanimelist.net/images/anime/1.jpg',
 *   { width: 400, quality: 80 }
 * )
 * ```
 */
export const optimizeMediaByUrl = async (
  imageUrl: string,
  options: OptimizeOptions = {}
): Promise<OptimizedMedia> => {
  const normalizedImageUrl = normalizeImageUrl(imageUrl)
  const normalizedOptions = normalizeOptimizeOptions(options)

  const key = mediaCache.keyFromUrl(normalizedImageUrl, normalizedOptions)

  return singleFlight(key, () =>
    withCache<OptimizedMedia>({
      key,
      getCache: () =>
        mediaCache.getFromUrl(normalizedImageUrl, normalizedOptions),
      setCache: (_, value) => {
        writeInBackground(() =>
          mediaCache.setFromUrl(normalizedImageUrl, normalizedOptions, value)
        )
        return Promise.resolve()
      },
      compute: async () => {
        const buffer = await fetchImageBuffer(normalizedImageUrl)
        return (
          degradeIfQueueFull(buffer, normalizedOptions.width) ??
          optimizeMediaImageBuffer(buffer, normalizedOptions)
        )
      },
      shouldCache: (value) => !isUncacheable(value),
    })
  )
}
