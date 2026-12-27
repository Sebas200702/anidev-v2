/**
 * @module domains/media/cache/media-cache/keys
 * @remarks Builds deterministic cache keys from semantic media paths or normalized source URLs
 * combined with optimization options, so distinct transform requests never collide.
 */
import { LARGEST_BACKDROP, READABLE_LOGO } from '@media/constants'
import type { OptimizeOptions } from '@media/utils/image/optimize-util'
import type { SemanticMediaPath } from '@media/types/media-types'

/**
 * Format key segment. WebP carries a revision so bytes encoded with an older
 * encoder tuning are recomputed instead of served from the disk cache.
 */
const formatTag = (format?: string): string => `${format ?? 'webp'}2`

/**
 * Key tags of media types served through a variant pick, so images cached
 * before the pick (or a change to it) are recomputed.
 */
const PICK_TAGS: Readonly<Record<string, string>> = {
  [READABLE_LOGO.mediaType]: `:${READABLE_LOGO.cacheTag}`,
  [LARGEST_BACKDROP.mediaType]: `:${LARGEST_BACKDROP.cacheTag}`,
}

/**
 * Builds a deterministic cache key for optimized media.
 *
 * @remarks Keys embed entity segments, media type/size/index, and optimization parameters
 * (`width`, `quality`, `format`, `source`) so distinct transform requests never collide.
 * URL-based keys use an `optimized:url:` prefix instead.
 * @param params - Semantic media path or raw image URL
 * @param options - Optimization options affecting output bytes
 * @returns Cache key string
 * @throws Does not throw
 * @example
 * ```typescript
 * buildKey(
 *   { entityType: MediaEntity.ANIME, entityId: 5114, mediaType: MediaType.POSTER, mediaSize: MediaSize.LARGE },
 *   { width: 400, quality: 75, format: 'webp' }
 * )
 * // "optimized:anime:5114:poster:large:1:w400:q75:fwebp2:s"
 * ```
 */
export const buildKey = (
  params: SemanticMediaPath | string,
  options: OptimizeOptions
): string => {
  if (typeof params === 'string') {
    return `optimized:url:${params}:w${options.width ?? 'auto'}:q${options.quality ?? 'auto'}:f${formatTag(options.format)}:s${options.source ?? ''}`
  }

  const isPickedLogo =
    params.mediaType === READABLE_LOGO.mediaType && (params.mediaId ?? 1) === 1
  const surface =
    isPickedLogo && options.surface ? `:on-${options.surface}` : ''
  const stored = options.asset ? `:a${options.asset}` : ''
  const asset = options.pin ? `:p${options.pin}` : stored
  const tag = `${PICK_TAGS[params.mediaType] ?? ''}${surface}${asset}`
  return `optimized:${params.entityType}:${params.entityId}:${params.mediaType}:${params.mediaSize}:${params.mediaId ?? 1}:w${options.width ?? 'auto'}:q${options.quality ?? 'auto'}:f${formatTag(options.format)}:s${options.source ?? ''}${tag}`
}

/**
 * Builds a deterministic cache key for raw (non-optimized) media assets.
 *
 * @remarks Uses a `raw:` prefix and omits optimization parameters since raw assets are served
 * as-is without transformation.
 * @param params - Semantic media path
 * @returns Cache key string
 * @example
 * ```typescript
 * buildRawKey({ entityType: MediaEntity.EPISODE, entityId: 1, mediaType: 'op', mediaSize: MediaSize.DEFAULT })
 * // "raw:episode:1:op:default:1"
 * ```
 */
export const buildRawKey = (params: SemanticMediaPath): string => {
  const version = params.version ?? 'default'
  const resolution = params.resolution ?? 'default'
  return `raw:${params.entityType}:${params.entityId}:${params.mediaType}:${params.mediaSize}:${params.mediaId ?? 1}:v${version}:r${resolution}`
}

/**
 * Builds a cache key for raw media metadata (resolved src URL).
 *
 * @remarks Uses a `meta:` prefix distinct from the binary `raw:` prefix so metadata
 * lookups remain lightweight even when binary caching is skipped.
 * @param params - Semantic media path
 * @returns Cache key string
 */
export const buildRawMetaKey = (params: SemanticMediaPath): string => {
  const version = params.version ?? 'default'
  const resolution = params.resolution ?? 'default'
  return `meta:${params.entityType}:${params.entityId}:${params.mediaType}:${params.mediaSize}:${params.mediaId ?? 1}:v${version}:r${resolution}`
}
