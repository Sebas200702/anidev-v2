/**
 * View data of a search page: header text, pagination links, tab counts.
 *
 * @module domains/search/components/search-header/page-view
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_PAGE_SIZE } from '@search/constants'
import type { LandingView } from '@search/services/search-page'
import { buildSearchChips } from '@search/utils/search-links'
import { buildSearchMetadata } from '@search/utils/search-metadata'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import { buildEyebrow, buildSummary } from './header-text'

const buildLandingMeta = (locale?: Locale) => {
  const t = translator(locale)
  return {
    heading: t('Search everything'),
    title: t('Search anime, manga, music and people - AniDev'),
    description: t(
      'Search and filter every AniDev catalog: anime, manga, music, characters, artists, staff, studios and magazines.'
    ),
  }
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
  locale?: Locale
}

/** Text of the page: metadata (`<title>`, description), eyebrow and summary. */
const buildSearchPageHeader = ({
  state,
  landing,
  chips,
  total,
  pageCount,
  catalogCount,
  locale,
}: SearchPageHeaderInput) => {
  const meta = state
    ? buildSearchMetadata(
        state,
        { all: chips.map(({ label }) => label) },
        total,
        locale
      )
    : buildLandingMeta(locale)
  const eyebrow = buildEyebrow(state, locale)
  const records =
    landing?.counts.reduce((sum, { total: count }) => sum + (count ?? 0), 0) ??
    0
  const summary = buildSummary({
    landing,
    records,
    state,
    total,
    pageCount,
    chips,
    catalogCount,
    locale,
  })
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
): Record<string, number> => {
  if (groups) {
    return {
      all: total,
      ...Object.fromEntries(groups.map((group) => [group.type, group.total])),
    }
  }
  return state && resultTotal !== undefined ? { [state.type]: resultTotal } : {}
}

export interface SearchPageViewInput {
  /** Parsed search state; `null` on the `/search` landing. */
  state: SearchUrlState | null
  landing?: LandingView
  all?: { groups: { type: string; total: number }[] }
  result?: { total: number }
  /** Facet labels of the active catalog filters. */
  labels: Parameters<typeof buildSearchChips>[1]
  total: number
  locale?: Locale
  size?: number
}

/** Everything the search page derives from its loaded data, in one place. */
export const buildSearchPageView = ({
  state,
  landing,
  all,
  result,
  labels,
  total,
  locale,
  size = SEARCH_PAGE_SIZE,
}: SearchPageViewInput) => {
  const chips = state ? buildSearchChips(state, labels, locale) : []
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / size))
  return {
    chips,
    pageCount,
    tabCounts: buildSearchTabCounts(state, total, all?.groups, result?.total),
    ...buildSearchPageHeader({
      state,
      landing,
      chips,
      total,
      pageCount,
      catalogCount: all?.groups.length,
      locale,
    }),
    ...buildSearchPageLinks(state, pageCount),
  }
}
