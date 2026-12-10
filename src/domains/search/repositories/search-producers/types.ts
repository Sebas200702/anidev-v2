/**
 * Row and query types of the producer searches.
 *
 * @module domains/search/repositories/search-producers/types
 */
import type { ANIME_PRODUCER_ROLES } from '@anime/constants'
import type {
  SEARCH_MAGAZINE_SORTS,
  SEARCH_STUDIO_SORTS,
} from '@search/constants'

/** An `anime_producer.role` a studios search can be scoped to. */
export type StudioSearchRole = (typeof ANIME_PRODUCER_ROLES)[number]

/** Sort of a studios search. */
export type StudioSearchSort = (typeof SEARCH_STUDIO_SORTS)[number]

/** Sort of a magazines search. */
export type MagazineSearchSort = (typeof SEARCH_MAGAZINE_SORTS)[number]

/**
 * A page request of a producer search.
 *
 * @remarks Without a (non-blank) `query` the search browses: no text match,
 * most titles first.
 */
export type ProducerSearchQuery = {
  query?: string
  page: number
  limit: number
  /** At least this many visible titles (in the role scope for studios). */
  minTitles?: number
}

/** A page request of the studios search (`type=studios`). */
export type StudioSearchQuery = ProducerSearchQuery & {
  /** Credit roles counted; omitted or empty = every role. */
  role?: StudioSearchRole[]
  /** Founding decade (`1990` → established 1990–1999). */
  decade?: number
  sort?: StudioSearchSort
}

/** A page request of the magazines search (`type=magazines`). */
export type MagazineSearchQuery = ProducerSearchQuery & {
  /** Only magazines with at least one manga currently publishing. */
  active?: boolean
  sort?: MagazineSearchSort
}

/** An anime company row (`type=studios`). */
export type StudioSearchRow = {
  malId: number
  name: string
  works: number
  established: string | null
  role: string
  /** A logo exists in `producer_media`. */
  hasLogo: boolean
}

/** A manga magazine row (`type=magazines`). */
export type MagazineSearchRow = {
  malId: number
  name: string
  works: number
  topMangaId: number | null
  topMangaTitle: string | null
  /** A logo exists in `producer_media`. */
  hasLogo: boolean
}
