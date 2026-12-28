/**
 * Builds heading, title and description of a composed search page.
 *
 * @module domains/search/utils/search-metadata/metadata
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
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
  total: number,
  locale?: Locale
): SearchMetadata => {
  const t = translator(locale)
  const catalog = t(SEARCH_TYPE_LABELS[state.type])
  const facets = labels.all ?? [
    ...(labels.genre ?? []),
    ...(labels.status ?? []),
    ...(labels.format ?? []),
    ...(state.producer ?? []).map((id) => `${t('Studio')} #${id}`),
    ...(state.year ? [String(state.year)] : []),
    ...[getYearRangeLabel(state.yearFrom, state.yearTo) ?? []].flat(),
    ...(state.season ? [state.season] : []),
    ...(state.scoreMin !== undefined
      ? [t('score {score}+', { score: state.scoreMin })]
      : []),
  ]

  const noun = catalog.toLowerCase()
  let heading = t('Browse {catalog}', { catalog: noun })
  if (state.q)
    heading = t('{catalog} results for “{q}”', { catalog, q: state.q })
  else if (facets.length) heading = `${catalog}: ${facets.join(', ')}`
  const pageSuffix =
    state.page > 1 ? ` - ${t('Page {page}', { page: state.page })}` : ''
  const scope = facets.length && state.q ? ` (${facets.join(', ')})` : ''
  const matches = state.q
    ? t('{count} {catalog} matches for “{q}”', {
        count: total,
        catalog: noun,
        q: state.q,
      })
    : t('{count} {catalog} matches', { count: total, catalog: noun })

  return {
    heading,
    title: `${heading}${pageSuffix} - AniDev`,
    description: `${matches}${scope}. ${t('Browse and filter the AniDev catalog.')}`,
  }
}
