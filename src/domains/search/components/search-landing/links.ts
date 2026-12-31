/**
 * Links of the `/search` landing.
 *
 * @module domains/search/components/search-landing/links
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_PAGE_TYPES, SEARCH_TYPE_LABELS } from '@search/constants'
import type { CatalogCount, RecentSearch } from '@search/services/search-page'
import {
  buildSearchPath,
  slugify,
  type SearchType,
  type SearchUrlState,
} from '@search/utils/search-url'
import { COUNT_UNITS } from './constants'
import type { LandingLink } from './types'
import { groupNumber } from '@shared/i18n/format/number'

const buildBaseState = (type: SearchType): SearchUrlState => ({
  type,
  genre: [],
  status: [],
  format: [],
  page: 1,
})

const isPageType = (scope: string): scope is SearchType =>
  (SEARCH_PAGE_TYPES as readonly string[]).includes(scope)

/** Recent searches as links; unknown scopes fall back to `all`. */
export const toRecentLinks = (
  recents: readonly RecentSearch[]
): LandingLink[] =>
  recents.map(({ scope, query }) => {
    const type = isPageType(scope) ? scope : 'all'
    return {
      label: query,
      scope: SEARCH_TYPE_LABELS[type],
      href: buildSearchPath({ ...buildBaseState(type), q: query }),
    }
  })

/** One tile per catalog, with its size when known. */
export const toCatalogTiles = (
  counts: readonly CatalogCount[],
  locale?: Locale
): LandingLink[] =>
  counts.map(({ type, total, art }) => ({
    art,
    type,
    label: SEARCH_TYPE_LABELS[type],
    href: buildSearchPath(buildBaseState(type)),
    count:
      total === null
        ? undefined
        : `${groupNumber(locale, total)} ${translator(locale)(COUNT_UNITS[type])}`,
  }))

/** Anime genre pages, with their title counts. */
export const toGenreLinks = (
  genres: readonly { name: string; count: number; imageUrl?: string }[],
  locale?: Locale
): LandingLink[] =>
  genres.map(({ name, count, imageUrl }) => ({
    imageUrl,
    label: name,
    count: groupNumber(locale, count),
    href: buildSearchPath({
      ...buildBaseState('anime'),
      genre: [slugify(name)],
    }),
  }))
