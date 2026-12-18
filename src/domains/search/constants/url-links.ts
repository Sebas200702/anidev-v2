/**
 * Facet lists and labels of the search-URL codec and the page links built
 * from it (active-filter chips, legacy query strings).
 *
 * @module domains/search/constants/url-links
 */
import type { ResolvedFacets } from '@search/services/search-facets'
import type { SearchSlugFacet, SearchUrlKey } from '@search/utils/search-url'

/** Multi-value slug facets of a search URL, in canonical order. */
export const SEARCH_SLUG_FACETS: readonly SearchSlugFacet[] = [
  'genre',
  'status',
  'format',
  'demo',
  'role',
  'kind',
  'lang',
  'listen',
]

/**
 * Facets the search state always carries as arrays (`genre`, `status`,
 * `format`); clearing their last value leaves `[]`, while the newer facets
 * drop to `undefined`.
 */
export const SEARCH_REQUIRED_ARRAY_FACETS: ReadonlySet<string> = new Set([
  'genre',
  'status',
  'format',
])

/** Prefix of each facet's active-filter chips. */
export const SEARCH_FACET_NAMES: Readonly<Record<string, string>> = {
  genre: 'Genre',
  status: 'Status',
  format: 'Format',
  demo: 'Demographic',
  role: 'Role',
  kind: 'Kind',
  lang: 'Language',
  listen: 'Listen on',
  producer: 'Studio',
  magazine: 'Magazine',
  year: 'Year',
  yearRange: 'Years',
  season: 'Season',
  decade: 'Decade',
  scoreMin: 'Score',
  min: 'Minimum',
}

/** Resolved field holding the stored names of each slug facet. */
export const SEARCH_RESOLVED_FACET_FIELDS: Partial<
  Record<SearchSlugFacet, keyof ResolvedFacets>
> = {
  genre: 'genre',
  status: 'status',
  format: 'type',
  demo: 'demographic',
  lang: 'language',
}

/** Display names of the `listen-<provider>` slugs. */
export const SEARCH_PROVIDER_LABELS: Readonly<Record<string, string>> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  amazon: 'Amazon Music',
}

/** Old query-string parameter names and the URL key each one became. */
export const SEARCH_LEGACY_ALIASES: Readonly<Record<string, SearchUrlKey>> = {
  query: 'q',
  scoreMin: 'score',
}

/** URL keys that take several values, joined with `+` in a segment. */
export const SEARCH_LIST_KEYS: readonly SearchUrlKey[] = [
  ...SEARCH_SLUG_FACETS,
  'producer',
  'magazine',
]
