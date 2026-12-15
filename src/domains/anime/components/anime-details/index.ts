/**
 * Public exports for the anime detail page composer.
 *
 * @module domains/anime/components/anime-details
 * @remarks
 * Re-exports the {@link AnimeDetails} page composer, the per-tab
 * {@link AnimeDetailPanel} (also rendered alone by the tab partial), their
 * props contracts and the tab derivation the page route can reuse.
 *
 * @see {@link AnimeDetailsProps}
 */

export { default as AnimeDetails } from './anime-details.astro'
export { default as AnimeDetailPanel } from './panel.astro'
export { formatSeasonYear, isKnownValue } from './format'
export { getDetailSections } from './helpers'
export { filterOverviewRelated } from './overview-related'
export type {
  AnimeDetailPanelProps,
  AnimeDetailsProps,
  DetailSectionInput,
} from './types'
