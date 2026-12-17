/**
 * Scene-index answer fixtures of the image search (showcase only).
 *
 * @module domains/search/fixtures/image-search-scene
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { baseResult } from './image-search'

/** Own scene index answered: anime + episode 5 at 12:34 (S21). */
export const imageSearchSceneIndexFixture: ImageSearchResult = {
  ...baseResult,
  layer: 'scene',
  layersTried: ['hash', 'scene'],
  matchType: undefined,
  scene: {
    malId: 52991,
    episode: 5,
    from: 752,
    to: 756,
    at: 754,
    similarity: 0.953,
  },
}

/** Own scene index matched an opening frame: anime + "Opening" (S22). */
export const imageSearchSceneOpeningFixture: ImageSearchResult = {
  ...imageSearchSceneIndexFixture,
  scene: { malId: 52991, segment: 'op', similarity: 0.961 },
}
