/**
 * @module domains/media/services/optimize-media/service
 * @remarks Resolves and optimizes media for a semantic path with read-through caching.
 * Full pipeline: resolve candidates → fetch the first live one → optimize → cache.
 * An upstream that answers 403/404/410 falls through to the next candidate, then to
 * the entity's own placeholder (never cached). The preferred title logo is
 * swapped for a lighter variant when it would vanish on a dark surface; that
 * pick is cached per slot, so every other width fetches a single logo.
 */
import { withCache } from '@lib/cache'
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/app-error'
import {
  normalizeOptimizeOptions,
  type OptimizeOptions,
} from '@media/utils/image/optimize-util'
import { mediaServiceConfig } from '@media/config'
import { mediaCache } from '@media/cache/media-cache'
import { optimizeMediaImageBuffer } from '@media/services/image-optimizer'
import { resolveMediaCandidates } from '@media/services/resolve-media'
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import { isMediaPlaceholderUrl } from '@utils/media-placeholder'
import type {
  OptimizedMedia,
  SemanticMediaPath,
} from '@media/types/media-types'
import type { OptimizeMediaHooks } from './types'
import { fetchFirstAvailable, readableLogoKey } from './helpers'
import { fetchReadableLogoCached } from '@media/services/readable-logo'
import { READABLE_LOGO } from '@media/constants'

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
  let isPlaceholder = false

  const optimized = await withCache({
    key: mediaCache.key(resolvedParams, normalizedOptions),
    getCache: () => mediaCache.get(resolvedParams, normalizedOptions),
    setCache: (_, value) =>
      mediaCache.set(resolvedParams, normalizedOptions, value),
    compute: async () => {
      await hooks.onCacheMiss?.()
      const candidates = await resolveMediaCandidates(
        resolvedParams,
        normalizedOptions.source,
        normalizedOptions.width
      )
      const placeholderUrl = mediaServiceConfig.defaultPlaceholderUrl
      const isPreferredLogo =
        resolvedParams.mediaType === READABLE_LOGO.mediaType &&
        (resolvedParams.mediaId ?? 1) <= 1
      const fetched = isPreferredLogo
        ? await fetchReadableLogoCached(
            readableLogoKey(resolvedParams, normalizedOptions.source),
            candidates,
            fetchImageBuffer
          )
        : await fetchFirstAvailable(candidates, fetchImageBuffer)
      const buffer = fetched?.buffer ?? (await fetchImageBuffer(placeholderUrl))
      isPlaceholder =
        !fetched ||
        fetched.asset.src === placeholderUrl ||
        isMediaPlaceholderUrl(fetched.asset.src)
      return optimizeMediaImageBuffer(buffer, normalizedOptions)
    },
    shouldCache: () => !isPlaceholder,
  })

  return isPlaceholder ? { ...optimized, isPlaceholder } : optimized
}
