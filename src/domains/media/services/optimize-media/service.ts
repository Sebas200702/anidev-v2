/**
 * @module domains/media/services/optimize-media/service
 * @remarks Resolves and optimizes media for a semantic path with read-through caching.
 * Full pipeline: resolve candidates → fetch the first live one → optimize → cache.
 * An upstream that answers 403/404/410 falls through to the next candidate, then to
 * a stand-in artwork (cached for a while), then to the entity's own placeholder
 * (never cached). The preferred title logo is
 * swapped for a lighter variant when it would vanish on a dark surface, and
 * the preferred background for its highest-resolution variant; both picks
 * are cached per slot, so every other width fetches a single image.
 */
import { withCache } from '@lib/cache'
import { singleFlight } from '@lib/cache/single-flight'
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError, RateLimitedError } from '@shared/errors/app-error'
import {
  normalizeOptimizeOptions,
  type OptimizeOptions,
} from '@media/utils/image/optimize-util'
import { mediaServiceConfig } from '@media/config'
import { mediaCache } from '@media/cache/media-cache'
import { optimizeMediaImageBuffer } from '@media/services/image-optimizer'
import { resolveMediaCandidates } from '@media/services/resolve-media'
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import { fetchFirstAvailable } from '@media/utils/media-candidates'
import type {
  OptimizedMedia,
  SemanticMediaPath,
} from '@media/types/media-types'
import type { OptimizeMediaHooks } from './types'
import { fetchFallback, isArtwork } from './fallback'
import { fetchPreferred } from './pick'
import { degradeIfQueueFull, isUncacheable, writeInBackground } from './degrade'

/**
 * Resolves and optimizes media for a semantic path with caching.
 *
 * @remarks Full pipeline: resolve asset → fetch buffer → optimize → cache. Uses
 * {@link withCache} with {@link mediaCache.key} for read-through caching.
 * @param params - Parsed media path segments, or `null` when invalid
 * @param options - Optimization options (width, quality, format, source)
 * @param hooks - Caller callbacks; `onCacheMiss` runs before any origin work
 * (the route spends its rate-limit miss budget there)
 * @returns Optimized image buffer and MIME type; `isPlaceholder` is `true` when the
 * default placeholder was served (never cached)
 * @throws {DomainError} With `INVALID_IMAGE_PATH` (HTTP 400) when the path is invalid
 * @throws Whatever `hooks.onCacheMiss` rejects with; nothing is fetched then
 * @see {@link mediaCache} for cache key format and TTL
 * @example
 * ```typescript
 * const optimized = await optimizeMedia(parsedPath, {
 *   width: 400,
 *   quality: 75,
 *   format: 'webp',
 *   source: 'myanimelist',
 * })
 * ```
 */
export const optimizeMedia = async (
  params: SemanticMediaPath | null,
  options: OptimizeOptions = {},
  hooks: OptimizeMediaHooks = {}
): Promise<OptimizedMedia> => {
  if (!params) {
    throw new DomainError(ErrorCodes.INVALID_IMAGE_PATH, 'Invalid media path', {
      params,
    })
  }

  const normalizedOptions = normalizeOptimizeOptions(options)
  const resolvedParams = params
  const key = mediaCache.key(resolvedParams, normalizedOptions)

  // Concurrent identical requests share one cache read + compute + write.
  // Only the leader charges `onCacheMiss`: waiters cause no origin work.
  const run = (): Promise<OptimizedMedia> => {
    let isLeader = false
    return singleFlight(key, () => {
      isLeader = true
      return load()
    }).catch((error: unknown) => {
      // A leader's own rate limit must not fail its waiters: they retry once
      // through the flight, are charged their own budget and may lead.
      if (!isLeader && !retried && error instanceof RateLimitedError) {
        retried = true
        return run()
      }
      throw error
    })
  }
  let retried = false

  const load = () =>
    withCache<OptimizedMedia>({
      key,
      getCache: () => mediaCache.get(resolvedParams, normalizedOptions),
      setCache: (_, value) => {
        writeInBackground(() =>
          mediaCache.set(resolvedParams, normalizedOptions, value)
        )
        return Promise.resolve()
      },
      compute: async () => {
        await hooks.onCacheMiss?.()
        const candidates = await resolveMediaCandidates(
          resolvedParams,
          normalizedOptions.source,
          normalizedOptions.width
        )
        const placeholderUrl = mediaServiceConfig.defaultPlaceholderUrl
        const hasArtwork = candidates.some((asset) =>
          isArtwork(asset, placeholderUrl)
        )
        const own = hasArtwork
          ? await fetchPreferred(
              resolvedParams,
              normalizedOptions,
              candidates,
              fetchImageBuffer
            )
          : undefined
        const fallback =
          own ??
          (await fetchFallback(
            resolvedParams,
            placeholderUrl,
            fetchImageBuffer
          ))
        // No stand-in either: the slot's own placeholder, when it has one.
        const fetched =
          fallback ??
          (hasArtwork
            ? undefined
            : await fetchFirstAvailable(candidates, fetchImageBuffer))
        const buffer =
          fetched?.buffer ?? (await fetchImageBuffer(placeholderUrl))
        const isPlaceholder =
          !fetched || !isArtwork(fetched.asset, placeholderUrl)
        const media =
          degradeIfQueueFull(buffer, normalizedOptions.width) ??
          (await optimizeMediaImageBuffer(buffer, normalizedOptions))
        if (isPlaceholder) return { ...media, isPlaceholder }
        return !own && fallback ? { ...media, isFallback: true } : media
      },
      shouldCache: (value) => !isUncacheable(value),
    })

  return run()
}
