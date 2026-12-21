/**
 * Types of the composed search-URL codec.
 *
 * @module domains/search/utils/search-url/types
 */
import type {
  SEARCH_PAGE_TYPES,
  SEARCH_SEASONS,
  SEARCH_URL_KEYS,
} from '@search/constants'

/** Page addressed by a search URL: one catalog, or `all`. */
export type SearchType = (typeof SEARCH_PAGE_TYPES)[number]

/** Segment key of a search URL. */
export type SearchUrlKey = (typeof SEARCH_URL_KEYS)[number]

/** Season accepted by `season-<value>`. */
export type SearchSeason = (typeof SEARCH_SEASONS)[number]

/**
 * Everything a search URL encodes. Facet values are slugs (lowercase,
 * hyphenated); the route maps them back to catalog values. Facets beyond
 * the original anime trio are optional: absent means "not filtered".
 */
export interface SearchUrlState {
  type: SearchType
  /** Normalized free text (words separated by one space). */
  q?: string
  /**
   * Result id of an image search (`<mode>-<64 hex>`, S27): the image is the
   * query source instead of text. Exclusive with `q`; anime only.
   */
  img?: string
  genre: string[]
  status: string[]
  format: string[]
  /** Demographics (anime, manga). */
  demo?: string[]
  /** Cast role (characters) or company role (studios). */
  role?: string[]
  /** Staff kind: `voice-actor` or `staff`. */
  kind?: string[]
  /** Dub languages (characters, staff). */
  lang?: string[]
  /** Streaming providers (music, artists). */
  listen?: string[]
  /** MAL producer ids (studios), sorted. */
  producer?: number[]
  /** MAL magazine ids (manga serialization), sorted. */
  magazine?: number[]
  year?: number
  /** Inclusive start of a year range (`from-<year>`). */
  yearFrom?: number
  /** Inclusive end of a year range (`to-<year>`). */
  yearTo?: number
  season?: SearchSeason
  /** First year of a decade (staff birth, studio founding). */
  decade?: number
  scoreMin?: number
  /** Minimum titles (studios, magazines) or songs (artists). */
  min?: number
  /** Sort field; valid values depend on the type. */
  sort?: string
  page: number
}

/** Multi-value slug facets of {@link SearchUrlState}. */
export type SearchSlugFacet =
  | 'genre'
  | 'status'
  | 'format'
  | 'demo'
  | 'role'
  | 'kind'
  | 'lang'
  | 'listen'

/** Result of parsing the segments after `/search`. */
export type SearchParseResult =
  | { ok: true; state: SearchUrlState }
  | { ok: false }
