/**
 * Builds heading, title and description of a composed search page.
 *
 * @module domains/search/utils/search-metadata/metadata
 */
import { SEARCH_TYPE_LABELS } from '@search/constants'
import {
  getYearRangeLabel,
  type SearchUrlState,
} from '@search/utils/search-url'

/** Human labels of the facets, resolved from the catalog vocabulary. */
export interface SearchFacetLabels {
  genre?: string[]
  status?: string[]
  format?: string[]
  /**
   * Labels of every applied facet, any catalog (the page's chips). When
   * given they replace the anime-only labels above.
   */
  all?: string[]
}

/** Texts a search page needs for its `<h1>` and `<head>`. */
export interface SearchMetadata {
  heading: string
  title: string
  description: string
}

/**
 * Composes metadata from the state: keyword and facets in the heading, the
 * page number in the title after page 1.
 */
export const buildSearchMetadata = (
  state: SearchUrlState,
  labels: SearchFacetLabels,
  total: number
): SearchMetadata => {
  const catalog = SEARCH_TYPE_LABELS[state.type]
  const facets = labels.all ?? [
    ...(labels.genre ?? []),
    ...(labels.status ?? []),
    ...(labels.format ?? []),
    ...(state.producer ?? []).map((id) => `Studio #${id}`),
    ...(state.year ? [String(state.year)] : []),
    ...[getYearRangeLabel(state.yearFrom, state.yearTo) ?? []].flat(),
    ...(state.season ? [state.season] : []),
    ...(state.scoreMin !== undefined ? [`score ${state.scoreMin}+`] : []),
  ]

  let heading = `Browse ${catalog.toLowerCase()}`
  if (state.q) heading = `${catalog} results for “${state.q}”`
  else if (facets.length) heading = `${catalog}: ${facets.join(', ')}`
  const pageSuffix = state.page > 1 ? ` - Page ${state.page}` : ''
  const scope = facets.length && state.q ? ` (${facets.join(', ')})` : ''

  return {
    heading,
    title: `${heading}${pageSuffix} - AniDev`,
    description: `${total} ${catalog.toLowerCase()} matches${
      state.q ? ` for “${state.q}”` : ''
    }${scope}. Browse and filter the AniDev catalog.`,
  }
}
