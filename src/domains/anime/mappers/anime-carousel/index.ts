/**
 * Public exports for the carousel mapper unit.
 *
 * @module domains/anime/mappers/anime-carousel
 *
 * @see {@link mapCarouselItem}
 * @see {@link pickBestAsset}
 */

export { buildAnimeAssetUrl, buildArtworkPool, pickBestAsset } from './assets'
export { mapCarouselItem } from './mapper'
export type { MapCarouselItemInput } from './types'
