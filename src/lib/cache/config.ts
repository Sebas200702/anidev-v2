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

  /** Paginated or filtered anime list responses. Value: `'anime:list'`. */
  AnimeList = 'anime:list',

  /** Featured home carousel slides. Value: `'anime:carousel'`. */
  AnimeCarousel = 'anime:carousel',

  /** Core anime detail record without heavy joins. Value: `'anime:details'`. */
  AnimeDetails = 'anime:details',

  /** Character roster for an anime entry. Value: `'anime:characters'`. */
  AnimeCharacters = 'anime:characters',

  /** Paginated episode list pages for an anime. Value: `'anime:episodes'`. */
  AnimeEpisodes = 'anime:episodes',

  /** Single episode detail for an anime. Value: `'anime:episode'`. */
  AnimeEpisode = 'anime:episode',

  /** AniSkip segments for one episode and video length. Value: `'skip-times'`. */
  SkipTimes = 'skip-times',

  /** Full media asset list for an anime. Value: `'anime:media'`. */
  AnimeMedia = 'anime:media',

  /** Music track detail payloads. Value: `'music:details'`. */
  MusicDetails = 'music:details',

  /** Music tracks linked to an anime used by anime detail pages. Value: `'music:anime'`. */
  MusicByAnime = 'music:anime',

  /** Resolved song cover URL (or a remembered miss). Value: `'music:cover'`. */
  MusicCover = 'music:cover',

  /** Paginated or filtered music list responses. Value: `'music:list'`. */
  MusicList = 'music:list',

  /** Paginated producer (studio, licensor, magazine) list responses. Value: `'producer:list'`. */
  ProducerList = 'producer:list',

  /** Producer detail payload (names, credit counts). Value: `'producer:details'`. */
  ProducerDetails = 'producer:details',

  /** Character profiles, searches and appearance pages. Value: `'people:character'`. */
  PeopleCharacter = 'people:character',

  /** Person profiles, searches and credit pages. Value: `'people:person'`. */
  PeoplePerson = 'people:person',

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
