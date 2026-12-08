/**
 * Public exports for the anime detail page composer.
 *
 * @module domains/anime/components/anime-details
 * @remarks
 * Re-exports the {@link AnimeDetails} page composer, its props contract and
 * the section derivation the page route can reuse.
 *
 * @see {@link AnimeDetailsProps}
 */

export { default as AnimeDetails } from './anime-details.astro'
export { formatSeasonYear, isKnownValue } from './format'
export { getDetailSections } from './helpers'
export type { AnimeDetailsProps, DetailSectionInput } from './types'
