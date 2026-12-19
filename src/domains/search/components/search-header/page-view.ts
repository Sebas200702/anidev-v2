/**
 * View data of a search page: header text, pagination links, tab counts.
 *
 * @module domains/search/components/search-header/page-view
 */
import { SEARCH_PAGE_SIZE, SEARCH_TYPE_LABELS } from '@search/constants'
import type { LandingView } from '@search/services/search-page'
import { buildSearchChips } from '@search/utils/search-links'
import {
  buildSearchMetadata,
  buildSearchSummary,
} from '@search/utils/search-metadata'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'

const LANDING_META = {
  heading: 'Search everything',
  title: 'Search anime, manga, music and people - AniDev',
  description:
    'Search and filter every AniDev catalog: anime, manga, music, characters, artists, staff, studios and magazines.',
}

interface SearchPageHeaderInput {
  /** Parsed search state; `null` on the `/search` landing. */
  state: SearchUrlState | null
  landing?: LandingView
  chips: { label: string; facet: string }[]
  total: number
  pageCount: number
  /** Catalogs searched at once (the `all` view). */
  catalogCount?: number
}

/** Text of the page: metadata (`<title>`, description), eyebrow and summary. */
const buildSearchPageHeader = ({
  state,
  landing,
  chips,
  total,
  pageCount,
  catalogCount,
}: SearchPageHeaderInput) => {
  const meta = state
    ? buildSearchMetadata(
        state,
        { all: chips.map(({ label }) => label) },
        total
      )
    : LANDING_META
  const eyebrow = !state
    ? 'Search'
    : state.type === 'all'
      ? 'Search / All catalogs'
      : `Search / ${SEARCH_TYPE_LABELS[state.type]}`
  const records =
    landing?.counts.reduce((sum, { total: count }) => sum + (count ?? 0), 0) ??
    0
  const summary = landing
    ? `${records.toLocaleString('en-US')} records · ${landing.counts.length} catalogs · type 3 letters to start`
    : state
      ? buildSearchSummary({
          total,
          page: state.page,
          pageCount,
          chips,
          catalogs: catalogCount,
        })
      : undefined
  return { meta, eyebrow, summary }
}

/** `rel=prev` / `rel=next` paths of a paginated search listing. */
const buildSearchPageLinks = (
  state: SearchUrlState | null,
  pageCount: number
) => {
  const at = (page: number) =>
    state ? buildSearchPath({ ...state, page }) : undefined
  return {
    prevUrl: state && state.page > 1 ? at(state.page - 1) : undefined,
    nextUrl: state && state.page < pageCount ? at(state.page + 1) : undefined,
  }
}

/** Result count per tab: every group in the `all` view, else the one tab. */
const buildSearchTabCounts = (
  state: SearchUrlState | null,
  total: number,
  groups?: { type: string; total: number }[],
  resultTotal?: number
): Record<string, number> =>
  groups
    ? {
        all: total,
        ...Object.fromEntries(groups.map((group) => [group.type, group.total])),
      }
    : state && resultTotal !== undefined
      ? { [state.type]: resultTotal }
      : {}

/**
 * Phones list anime, manga and music as rows, without the top card
 * (mockup); the toolbar switches them between grid and list.
 */
const canListSearchView = (state: SearchUrlState | null) =>
  state?.type === 'anime' || state?.type === 'manga' || state?.type === 'music'

export interface SearchPageViewInput {
  /** Parsed search state; `null` on the `/search` landing. */
  state: SearchUrlState | null
  landing?: LandingView
  all?: { groups: { type: string; total: number }[] }
  result?: { total: number }
  /** Facet labels of the active catalog filters. */
  labels: Parameters<typeof buildSearchChips>[1]
  total: number
}

/** Everything the search page derives from its loaded data, in one place. */
export const buildSearchPageView = ({
  state,
  landing,
  all,
  result,
  labels,
  total,
}: SearchPageViewInput) => {
  const chips = state ? buildSearchChips(state, labels) : []
  const pageCount = Math.max(
    1,
    Math.ceil((result?.total ?? 0) / SEARCH_PAGE_SIZE)
  )
  return {
    chips,
    pageCount,
    canList: canListSearchView(state),
    tabCounts: buildSearchTabCounts(state, total, all?.groups, result?.total),
    ...buildSearchPageHeader({
      state,
      landing,
      chips,
      total,
      pageCount,
      catalogCount: all?.groups.length,
    }),
    ...buildSearchPageLinks(state, pageCount),
  }
}
