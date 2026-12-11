/**
 * Data loaders for the home feature showcase entries.
 *
 * @module domains/anime/showcase/loaders-feature
 * @remarks
 * Executed by the route, which falls back to the fixture. Each load draws a
 * new feature, as the home page does on every request.
 */
import type { AnimeFeatureKind } from '@anime/constants'
import { animeFeatureService } from '@anime/services/anime-feature'

/**
 * Builds the loader of one feature block.
 *
 * @param kind - `spotlight` or `banner`
 * @returns A loader yielding `{ feature, headingId }`, or `undefined`
 */
export const loadFeature = (kind: AnimeFeatureKind) => async () => {
  const feature = await animeFeatureService.getFeature(kind)
  return feature ? { feature, headingId: `showcase-${kind}` } : undefined
}
