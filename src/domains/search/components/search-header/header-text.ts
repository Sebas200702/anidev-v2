/**
 * Eyebrow and summary text of the search page header.
 *
 * @module domains/search/components/search-header/header-text
 */
import { SEARCH_TYPE_LABELS } from '@search/constants'
import type { LandingView } from '@search/services/search-page'
import { buildSearchSummary } from '@search/utils/search-metadata'
import type { SearchUrlState } from '@search/utils/search-url'

interface SummaryInput {
  landing?: LandingView
  records: number
  state: SearchUrlState | null
  total: number
  pageCount: number
  chips: { label: string; facet: string }[]
  catalogCount?: number
}

/** Breadcrumb-style label above the heading. */
export const buildEyebrow = (state: SearchUrlState | null) => {
  if (!state) return 'Search'
  if (state.type === 'all') return 'Search / All catalogs'
  return `Search / ${SEARCH_TYPE_LABELS[state.type]}`
}

/** Summary line: the landing teaser, the result summary, or nothing. */
export const buildSummary = ({
  landing,
  records,
  state,
  total,
  pageCount,
  chips,
  catalogCount,
}: SummaryInput) => {
  if (landing) {
    return `${records.toLocaleString('en-US')} records · ${landing.counts.length} catalogs · type 3 letters to start`
  }
  if (!state) return undefined
  return buildSearchSummary({
    total,
    page: state.page,
    pageCount,
    chips,
    catalogs: catalogCount,
  })
}
