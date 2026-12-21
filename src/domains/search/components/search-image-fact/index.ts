/**
 * Public exports of the image search page pieces.
 *
 * @module domains/search/components/search-image-fact
 */
export { default as SearchImageEmpty } from './search-image-empty.astro'
export { default as SearchImageFact } from './search-image-fact.astro'
export type { ImageEmptyView, ImageFact } from './types'
export { buildImageEmptyView, buildImageFact } from './view'
