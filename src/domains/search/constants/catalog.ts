/**
 * Catalogs, URL keys and limits of the composed search URLs.
 *
 * @module domains/search/constants/catalog
 */
import { ADULT_MANGA_GENRES } from '@manga/constants'

/**
 * Fewest characters a free-text query needs, everywhere it is searched: the
 * quick-search modal, `/search/**` pages and `GET /api/search[/all]`.
 */
export const SEARCH_QUERY_MIN_LENGTH = 3

/** Max search-history rows retained per user; older rows are pruned on record. */
export const SEARCH_HISTORY_PER_USER_CAP = 50

/**
 * `Cache-Control` for search-history responses: personalized and never shared,
 * so caches (browser or intermediary) must not store them.
 */
export const SEARCH_HISTORY_CACHE_CONTROL = 'private, no-store'

/**
 * Catalogs of the composed search page (`/search/...`), its tabs and
 * `GET /api/search` (`?type=`): `studios` are anime companies and
 * `magazines` manga magazines.
 */
export const CATALOG_SEARCH_TYPES = [
  'anime',
  'manga',
  'music',
  'characters',
  'artists',
  'staff',
  'studios',
  'magazines',
] as const

/** Catalogs `GET /api/search` can search — every page catalog. */
export const CATALOG_SEARCH_API_TYPES = CATALOG_SEARCH_TYPES

/**
 * First segment of a composed search URL: one catalog, or `all` — the
 * grouped page that searches every catalog at once (query only).
 */
export const SEARCH_PAGE_TYPES = ['all', ...CATALOG_SEARCH_TYPES] as const

/** `?type=` values that search people and need the people min length. */
export const CATALOG_SEARCH_PEOPLE_TYPES = ['characters', 'staff'] as const

/** Base path of the composed, indexable search URLs. */
export const SEARCH_PATH_PREFIX = '/search'

/**
 * Segment keys of a composed search URL, in canonical order. One state maps
 * to exactly one URL because {@link buildSearchPath} always emits this order.
 */
export const SEARCH_URL_KEYS = [
  'q',
  'genre',
  'status',
  'format',
  'demo',
  'role',
  'kind',
  'lang',
  'listen',
  'producer',
  'magazine',
  'year',
  'from',
  'to',
  'season',
  'decade',
  'score',
  'min',
  'sort',
  'page',
] as const

/** Seasons accepted in `season-<value>` segments. */
export const SEARCH_SEASONS = ['winter', 'spring', 'summer', 'fall'] as const

/** Max values joined with `+` inside one facet segment. */
export const SEARCH_MAX_FACET_VALUES = 5

/** Max length of the free-text query (mirrors the API schema). */
export const SEARCH_QUERY_MAX_LENGTH = 100

/** Highest page a composed URL may address (mirrors the API schema). */
export const SEARCH_MAX_PAGE = 10_000

/** Printed-media formats a manga `format-<slug>` may name (`manga.type`). */
export const SEARCH_MANGA_FORMATS = [
  'manga',
  'light_novel',
  'novel',
  'one_shot',
  'manhwa',
  'manhua',
  'doujinshi',
] as const

/** Publishing statuses a manga `status-<slug>` may name (`manga.status`). */
export const SEARCH_MANGA_STATUSES = [
  'currently_publishing',
  'finished',
  'on_hiatus',
  'discontinued',
] as const

/** Display label of each search page type (tabs, headings, titles). */
export const SEARCH_TYPE_LABELS = {
  all: 'All',
  anime: 'Anime',
  manga: 'Manga',
  music: 'Music',
  characters: 'Characters',
  artists: 'Artists',
  staff: 'Staff',
  studios: 'Studios',
  magazines: 'Magazines',
} as const satisfies Record<(typeof SEARCH_PAGE_TYPES)[number], string>

/** Results per page of a catalog on the search page. */
export const SEARCH_PAGE_SIZE = 24

/** Cards per catalog section on the grouped `all` page. */
export const SEARCH_ALL_PAGE_LIMIT = 6

/** Trending and recent searches shown on the `/search` landing. */
export const SEARCH_LANDING_LIST_LIMIT = 8

/** Top rated anime on the landing. */
export const SEARCH_LANDING_TOP_LIMIT = 6

/** Adult genres: never offered as browse links or filter options. */
export const SEARCH_HIDDEN_GENRES: readonly string[] = ADULT_MANGA_GENRES

/** Facets of an unfiltered first page (spread under a `type`). */
export const SEARCH_UNFILTERED_FACETS = {
  genre: [],
  status: [],
  format: [],
  page: 1,
}
