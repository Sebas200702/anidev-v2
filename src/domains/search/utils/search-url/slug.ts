/**
 * Slug helpers shared by the parser and the builder.
 *
 * @module domains/search/utils/search-url/slug
 */
import { compareCodePoints, slugify } from '@utils/string'

export { slugify }

/** Slugs, deduped and sorted so a facet set has one spelling. */
export const normalizeFacet = (values: readonly string[]): string[] =>
  [...new Set(values.map(slugify).filter(Boolean))].sort(compareCodePoints)
