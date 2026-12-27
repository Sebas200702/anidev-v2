/**
 * @module @media/config
 * @remarks Default configuration for media resolution, placeholder fallbacks, and image
 * optimization defaults used across the media delivery pipeline.
 */
import {
  MediaEntity,
  MediaType,
  type MediaServiceConfig,
} from '@media/types/media-types'

/**
 * Shared defaults for media lookup, placeholders, and supported assets.
 *
 * @remarks Consumed by {@link mediaService.resolveMedia} for placeholder URLs and by
 * {@link normalizeOptimizeOptions} callers for default quality/format baselines.
 * @see {@link MediaServiceConfig} for the typed configuration shape
 * @see {@link mediaService} for runtime usage
 * @example
 * ```typescript
 * import { mediaServiceConfig } from '@media/config'
 *
 * console.log(mediaServiceConfig.defaultQuality) // 75
 * console.log(mediaServiceConfig.defaultPlaceholderUrl)
 * ```
 */
export const mediaServiceConfig: MediaServiceConfig = {
  defaultQuality: 75,
  defaultFormat: 'webp',
  defaultPlaceholderUrl: '/placeholder.webp',
  supportedMediaTypes: [
    MediaType.POSTER,
    MediaType.COVER,
    MediaType.BANNER,
    MediaType.BACKGROUND,
    MediaType.CLEARART,
    MediaType.CLEARLOGO,
    MediaType.ICON,
    MediaType.VOLUME,
  ],
  supportedEntities: [
    MediaEntity.ANIME,
    MediaEntity.MANGA,
    MediaEntity.CHARACTER,
    MediaEntity.STAFF,
    MediaEntity.STUDIO,
    MediaEntity.MAGAZINE,
    MediaEntity.EPISODE,
    MediaEntity.MUSIC,
    MediaEntity.ARTIST,
  ],
}
