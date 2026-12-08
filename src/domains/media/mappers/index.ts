/**
 * @module @media/mappers
 * @remarks Barrel exports for media mappers covering semantic URL construction and asset
 * filtering/selection for the optimization pipeline.
 * @see {@link ./media-url-mapper} for building on-site media routes
 * @see {@link ./media-assets-mapper} for size/source filtering and index selection
 * @example
 * ```typescript
 * import { buildMediaUrl, mapFilteredMediaAssets } from '@media/mappers'
 * ```
 */

export {
  detectMediaSource,
  mapFilteredMediaAssets,
  mapIndexedMediaAsset,
} from './media-assets'
export { buildMediaUrl } from './media-url'
export { toRawMediaResponse } from './raw-media-response'
