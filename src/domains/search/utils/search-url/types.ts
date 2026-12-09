/**
 * Types of the composed search-URL codec.
 *
 * @module domains/search/utils/search-url/types
 */
import type { AnimeSortField } from '@anime/schemas/anime-list-schema'
import type { CATALOG_SEARCH_TYPES, SEARCH_SEASONS } from '@search/constants'

/** Catalog addressed by a search URL. */
export type SearchType = (typeof CATALOG_SEARCH_TYPES)[number]

/** Season accepted by `season-<value>`. */
export type SearchSeason = (typeof SEARCH_SEASONS)[number]

/**
 * Everything a search URL encodes. Facet values are slugs (lowercase,
 * hyphenated); the route maps them back to catalog values.
 */
export interface SearchUrlState {
  type: SearchType
  /** Normalized free text (words separated by one space). */
  q?: string
  genre: string[]
  status: string[]
  format: string[]
  /** MAL producer ids (studios), sorted. */
  producer?: number[]
  year?: number
  season?: SearchSeason
  scoreMin?: number
  sort?: AnimeSortField
  page: number
}

/** Result of parsing the segments after `/search`. */
export type SearchParseResult =
  | { ok: true; state: SearchUrlState }
  | { ok: false }
