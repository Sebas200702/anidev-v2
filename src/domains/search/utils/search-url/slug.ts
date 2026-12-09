/**
 * Slug helpers shared by the parser and the builder.
 *
 * @module domains/search/utils/search-url/slug
 */

/**
 * Lowercases and collapses everything that is not a letter, digit or dot
 * into single hyphens. Unicode letters survive, so `進撃の巨人` stays intact.
 */
export const slugify = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.]+/gu, '-')
    .replace(/^-+|-+$/g, '')

/** Slugs, deduped and sorted so a facet set has one spelling. */
export const normalizeFacet = (values: readonly string[]): string[] =>
  [...new Set(values.map(slugify).filter(Boolean))].sort()
