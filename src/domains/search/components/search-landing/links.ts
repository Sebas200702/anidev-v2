/**
 * Links of the `/search` landing.
 *
 * @module domains/search/components/search-landing/links
 */
import { SEARCH_PAGE_TYPES, SEARCH_TYPE_LABELS } from '@search/constants'
import type { CatalogCount, RecentSearch } from '@search/services/search-page'
import {
  buildSearchPath,
  slugify,
  type SearchType,
  type SearchUrlState,
} from '@search/utils/search-url'

/** A labelled link of the landing. */
export interface LandingLink {
  label: string
  href: string
  /** Catalog name shown beside the label. */
  scope?: string
  /** Formatted count with its unit (`30,561 titles`). */
  count?: string
  /** Catalog of the link (tiles pick their glyph from it). */
  type?: SearchType
}

/** What each catalog counts. */
const COUNT_UNITS: Record<Exclude<SearchType, 'all'>, string> = {
  anime: 'titles',
  manga: 'titles',
  music: 'songs',
  characters: 'characters',
  artists: 'artists',
  staff: 'people',
  studios: 'studios',
  magazines: 'magazines',
}

const base = (type: SearchType): SearchUrlState => ({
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
      href: buildSearchPath({ ...base(type), q: query }),
    }
  })

/** One tile per catalog, with its size when known. */
export const toCatalogTiles = (
  counts: readonly CatalogCount[]
): LandingLink[] =>
  counts.map(({ type, total }) => ({
    type,
    label: SEARCH_TYPE_LABELS[type],
    href: buildSearchPath(base(type)),
    count:
      total === null
        ? undefined
        : `${total.toLocaleString('en-US')} ${COUNT_UNITS[type]}`,
  }))

/** Anime genre pages, with their title counts. */
export const toGenreLinks = (
  genres: readonly { name: string; count: number }[]
): LandingLink[] =>
  genres.map(({ name, count }) => ({
    label: name,
    count: count.toLocaleString('en-US'),
    href: buildSearchPath({ ...base('anime'), genre: [slugify(name)] }),
  }))
