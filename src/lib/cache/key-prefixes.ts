/**
 * @module lib/cache/key-prefixes
 *
 * Canonical Redis key prefixes per cached resource type. Versioned prefixes
 * read their `:vN` from {@link CACHE_VERSIONS}.
 */
import { CACHE_VERSIONS } from './versions'

/**
 * Namespaced Redis key prefixes grouped by cached resource type.
 *
 * @remarks
 * Append stable identifiers after the prefix with a colon separator
 * (e.g. `anime:full:5114`). Do not include secrets or raw user input
 * without normalization.
 */
export const CacheKeyPrefix = {
  /** Full anime aggregate (details + relations); use for detail page payloads. Value: `'anime:full'`. */
  AnimeFull: 'anime:full',

  /** Staff credits for a single anime; invalidated when staff relations change. Value: `'anime:staff'`. */
  AnimeStaff: 'anime:staff',

  /**
   * Paginated or filtered anime list responses. Value: `'anime:list:v3'`.
   *
   * @remarks `v2`: searches rank by match closeness (`@lib/db/text-rank`).
   * `v3`: score ties follow the MAL rank.
   */
  AnimeList: `anime:list:v${CACHE_VERSIONS.animeList}`,

  /** Featured home carousel slides. Value: `'anime:carousel'`. */
  AnimeCarousel: 'anime:carousel',

  AuthArtwork: 'auth:artwork', // sign-in page backgrounds
  /** Core anime detail record without heavy joins. Value: `'anime:details'`. */
  AnimeDetails: `anime:details:v${CACHE_VERSIONS.animeDetails}`,

  /** Character roster for an anime entry. Value: `'anime:characters'`. */
  AnimeCharacters: 'anime:characters',

  /**
   * Order-independent timeline data (chain, branches, story edges) of an anime.
   * Value: `'anime:timeline:v1'`.
   */
  AnimeTimeline: `anime:timeline:v${CACHE_VERSIONS.animeTimeline}`,

  /** Poster cards of the works related to an anime. Value: `'anime:related'`. */
  AnimeRelated: 'anime:related',

  /** Paginated episode list pages for an anime. Value: `'anime:episodes'`. */
  AnimeEpisodes: 'anime:episodes',

  /** Single episode detail for an anime. Value: `'anime:episode'`. */
  AnimeEpisode: 'anime:episode',

  /** AniSkip segments for one episode and video length. Value: `'skip-times'`. */
  SkipTimes: 'skip-times',

  /** Full media asset list for an anime. Versioned: `animeMedia`. */
  AnimeMedia: `anime:media:v${CACHE_VERSIONS.animeMedia}`,

  /** Backdrop URL picked for an entity page banner. Value: `'anime:backdrop'`. */
  AnimeBackdrop: 'anime:backdrop',

  /** Music track detail payloads. Value: `'music:details:v2'`. */
  MusicDetails: `music:details:v${CACHE_VERSIONS.musicDetails}`,

  /** Music tracks linked to an anime used by anime detail pages. Value: `'music:anime'`. */
  MusicByAnime: 'music:anime',

  /** Resolved song cover URL (or a remembered miss). Value: `'music:cover'`. */
  MusicCover: 'music:cover',

  /**
   * Paginated or filtered music list responses. Value: `'music:list:v2'`.
   *
   * @remarks `v2`: cards gained `coverUrl`/`audioUrl`/`streams`/`anime`, so
   * entries cached with the older shape are never read back. `v3`: searches
   * rank by match closeness (`@lib/db/text-rank`).
   */
  MusicList: `music:list:v${CACHE_VERSIONS.musicList}`,

  /**
   * Music artist name searches. Value: `'music:artist-search:v2'`.
   *
   * @remarks `v2`: ranked by match closeness (`@lib/db/text-rank`).
   */
  MusicArtistSearch: `music:artist-search:v${CACHE_VERSIONS.musicArtistSearch}`,

  /** Artist detail payload and its paged anime lists. Value: `'music:artist-detail'`. */
  MusicArtistDetail: 'music:artist-detail',

  /** Paginated producer (studio, licensor, magazine) list responses. Value: `'producer:list'`. */
  ProducerList: 'producer:list',

  /** Producer detail payload (names, credit counts). Value: `'producer:details'`. */
  ProducerDetails: 'producer:details',

  /** Character profiles, searches and appearance pages. Value: `'people:character'`. */
  PeopleCharacter: 'people:character',

  /** Person profiles, searches and credit pages. Value: `'people:person'`. */
  PeoplePerson: 'people:person',

  /**
   * AniDev pages that the AniList/MyAnimeList links of one description resolve
   * to. Value: `'rich-text:links:v1'`.
   *
   * @remarks Bump the version when the stored shape (`{ [refKey]: '/path' }`)
   * or the route builders behind the paths change.
   */
  RichTextLinks: `rich-text:links:v${CACHE_VERSIONS.richTextLinks}`,

  /**
   * Quick-search All tab: the top cards and total of every catalog for one
   * query. Value: `'search:all:v1'` (bump it when the payload or order changes).
   */
  SearchAll: `search:all:v${CACHE_VERSIONS.searchAll}`,

  /**
   * Quick-search empty state: the most run text searches of the last days.
   * Value: `'search:trending:v1'`.
   */
  SearchTrending: `search:trending:v${CACHE_VERSIONS.searchTrending}`,

  /**
   * Quick-search preview extras of one catalog record.
   * Value: `'search:preview:v2'` (v2: staff dub languages).
   */
  SearchPreview: `search:preview:v${CACHE_VERSIONS.searchPreview}`,

  /**
   * Home trending dossier (one entry, same for everyone).
   *
   * @remarks `v2`: entries carry slug hrefs (`v1` held bare `/anime/:id`).
   */
  HomeTrending: `search:home-trending:v${CACHE_VERSIONS.homeTrending}`,

  /** Extended user profile preferences and display fields. Value: `'user:profile'`. */
  UserProfile: 'user:profile',
  /** Characters and banners offered as profile images. Value: `'user:gallery'`. */
  ProfileGallery: 'user:gallery',
  /** Colour mode and theme of a user. */
  UserAppearance: 'user:appearance',
} as const

/** Any value of {@link CacheKeyPrefix}. */
export type CacheKeyPrefix =
  (typeof CacheKeyPrefix)[keyof typeof CacheKeyPrefix]
