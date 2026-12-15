/**
 * @module lib/cache/config
 *
 * Canonical Redis key prefixes and TTL presets for domain cache layers.
 * Centralizes naming conventions so invalidation, observability, and new
 * cache modules stay consistent across anime, music, and user resources.
 *
 * @remarks
 * Prefix values are concatenated with domain-specific suffixes (e.g. MAL id)
 * at call sites. TTL enum values are in **seconds** as required by Redis
 * `EX` expiry options.
 *
 * @see {@link module:lib/cache/cache-store} for functions that consume TTL values
 * @see {@link CacheKeyPrefix} for namespaced key roots
 * @see {@link CacheTtl} for standard expiry durations
 */

/**
 * Namespaced Redis key prefixes grouped by cached resource type.
 *
 * @remarks
 * Append stable identifiers after the prefix with a colon separator
 * (e.g. `anime:full:5114`). Do not include secrets or raw user input
 * without normalization.
 */
export enum CacheKeyPrefix {
  /** Full anime aggregate (details + relations); use for detail page payloads. Value: `'anime:full'`. */
  AnimeFull = 'anime:full',

  /** Staff credits for a single anime; invalidated when staff relations change. Value: `'anime:staff'`. */
  AnimeStaff = 'anime:staff',

  /**
   * Paginated or filtered anime list responses. Value: `'anime:list:v3'`.
   *
   * @remarks `v2`: searches rank by match closeness (`@lib/db/text-rank`).
   * `v3`: score ties follow the MAL rank.
   */
  AnimeList = 'anime:list:v3',

  /** Featured home carousel slides. Value: `'anime:carousel'`. */
  AnimeCarousel = 'anime:carousel',

  /** Core anime detail record without heavy joins. Value: `'anime:details'`. */
  AnimeDetails = 'anime:details:v2',

  /** Character roster for an anime entry. Value: `'anime:characters'`. */
  AnimeCharacters = 'anime:characters',

  /**
   * Order-independent timeline data (chain, branches, story edges) of an anime.
   * Value: `'anime:timeline:v1'`.
   */
  AnimeTimeline = 'anime:timeline:v1',

  /** Poster cards of the works related to an anime. Value: `'anime:related'`. */
  AnimeRelated = 'anime:related',

  /** Paginated episode list pages for an anime. Value: `'anime:episodes'`. */
  AnimeEpisodes = 'anime:episodes',

  /** Single episode detail for an anime. Value: `'anime:episode'`. */
  AnimeEpisode = 'anime:episode',

  /** AniSkip segments for one episode and video length. Value: `'skip-times'`. */
  SkipTimes = 'skip-times',

  /** Full media asset list for an anime. Value: `'anime:media'`. */
  AnimeMedia = 'anime:media',

  /** Backdrop URL picked for an entity page banner. Value: `'anime:backdrop'`. */
  AnimeBackdrop = 'anime:backdrop',

  /** Music track detail payloads. Value: `'music:details:v2'`. */
  MusicDetails = 'music:details:v2',

  /** Music tracks linked to an anime used by anime detail pages. Value: `'music:anime'`. */
  MusicByAnime = 'music:anime',

  /** Resolved song cover URL (or a remembered miss). Value: `'music:cover'`. */
  MusicCover = 'music:cover',

  /**
   * Paginated or filtered music list responses. Value: `'music:list:v2'`.
   *
   * @remarks `v2`: cards gained `coverUrl`/`audioUrl`/`streams`/`anime`, so
   * entries cached with the older shape are never read back. `v3`: searches
   * rank by match closeness (`@lib/db/text-rank`).
   */
  MusicList = 'music:list:v4',

  /**
   * Music artist name searches. Value: `'music:artist-search:v2'`.
   *
   * @remarks `v2`: ranked by match closeness (`@lib/db/text-rank`).
   */
  MusicArtistSearch = 'music:artist-search:v2',

  /** Artist detail payload and its paged anime lists. Value: `'music:artist-detail'`. */
  MusicArtistDetail = 'music:artist-detail',

  /** Paginated producer (studio, licensor, magazine) list responses. Value: `'producer:list'`. */
  ProducerList = 'producer:list',

  /** Producer detail payload (names, credit counts). Value: `'producer:details'`. */
  ProducerDetails = 'producer:details',

  /** Character profiles, searches and appearance pages. Value: `'people:character'`. */
  PeopleCharacter = 'people:character',

  /** Person profiles, searches and credit pages. Value: `'people:person'`. */
  PeoplePerson = 'people:person',

  /**
   * AniDev pages that the AniList/MyAnimeList links of one description resolve
   * to. Value: `'rich-text:links:v1'`.
   *
   * @remarks Bump the version when the stored shape (`{ [refKey]: '/path' }`)
   * or the route builders behind the paths change.
   */
  RichTextLinks = 'rich-text:links:v1',

  /**
   * Quick-search All tab: the top cards and total of every catalog for one
   * query. Value: `'search:all:v1'` (bump it when the payload or order changes).
   */
  SearchAll = 'search:all:v1',

  /**
   * Quick-search empty state: the most run text searches of the last days.
   * Value: `'search:trending:v1'`.
   */
  SearchTrending = 'search:trending:v1',

  /**
   * Quick-search preview extras of one catalog record.
   * Value: `'search:preview:v2'` (v2: staff dub languages).
   */
  SearchPreview = 'search:preview:v2',

  /**
   * Home trending dossier (one entry, same for everyone).
   *
   * @remarks `v2`: entries carry slug hrefs (`v1` held bare `/anime/:id`).
   */
  HomeTrending = 'search:home-trending:v3',

  /** Extended user profile preferences and display fields. Value: `'user:profile'`. */
  UserProfile = 'user:profile',
}

/**
 * Standard cache TTL values in seconds for Redis `EX` expiry.
 *
 * @remarks
 * Choose shorter TTLs for frequently mutating data; longer for stable catalog
 * metadata. Values are numeric enum members usable directly in `cacheSet`.
 */
export enum CacheTtl {
  /** 300 seconds (5 minutes). Use for highly volatile or user-specific slices. */
  VeryShort = 300,

  /** 1800 seconds (30 minutes). Use for list pages with moderate update frequency. */
  Short = 1800,

  /** 3600 seconds (1 hour). Default for standard detail cache entries. */
  Medium = 3600,

  /** 86400 seconds (24 hours). Use for stable taxonomy or rarely edited records. */
  Long = 86400,

  /** 604800 seconds (7 days). Use for immutable or bulk-imported catalog blobs. */
  VeryLong = 604800,

  /** 2592000 seconds (30 days). Use for the last-known-good snapshot produced by `withStaleCache`. */
  Stale = 2592000,
}
