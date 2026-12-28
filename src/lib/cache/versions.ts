/**
 * @module lib/cache/versions
 *
 * Single source of truth for the version of every versioned cache payload.
 *
 * @remarks
 * A key is `<prefix>:v<N>:<id>`. Bumping `N` makes the new code read and write
 * fresh keys while old keys expire on their own, so it is safe with start-first
 * deploys (old and new containers overlap) and with rollbacks (the previous
 * image still finds its own keys). Never delete keys on deploy.
 *
 * Bump an entry whenever the cached payload changes **shape or content**
 * (a field added, removed, renamed, retyped, or an href/url format changed).
 * The shape half is enforced by `__tests__/cache-versions.test.ts`; a content
 * only change (same shape) cannot be detected and needs a manual bump.
 */
export const CACHE_VERSIONS = {
  animeFull: 8,
  animeCharacters: 4,
  animeStaff: 3,
  animeList: 6,
  animeDetails: 4,
  animeEpisodes: 3,
  animeEpisode: 3,
  animeTimeline: 2,
  animeMedia: 4,
  animeCarousel: 6,
  animeFeature: 7,
  animeSourceManga: 3,
  animeLanding: 4,
  mangaLanding: 4,
  mangaTicket: 1,
  musicLanding: 2,
  animeCalendar: 3,
  mangaCalendar: 3,
  authArtwork: 2,
  musicByAnime: 4,
  musicList: 8,
  musicDetails: 4,
  musicArtistSearch: 6,
  mangaDetail: 3,
  mangaFull: 3,
  mangaRelated: 5,
  mangaList: 7,
  mangaPageList: 1,
  producerStudioPage: 7,
  producerMagazinePage: 7,
  richTextLinks: 1,
  searchAll: 8,
  searchTrending: 1,
  searchLandingArt: 3,
  searchPreview: 7,
  homeTrending: 8,
  homeShelves: 1,
  searchFacetCounts: 2,
  searchPopularGenres: 1,
  catalogStats: 1,
  searchProducers: 7,
  characterSearch: 5,
  characterBrowseCount: 2,
  personSearch: 4,
  characterProfile: 5,
  characterAppearances: 4,
  personVoices: 4,
  personProfile: 6,
  personCredits: 4,
  peopleMedia: 4,
  personDecadeAnime: 4,
  personPositionCredits: 4,
  artistDetail: 12,
  artistMedia: 3,
  profileGallery: 3,
  userAppearance: 3,
  queueNext: 3,
  queueSimilar: 3,
  episodePlayback: 3,
  sourceDuration: 1,
  skipTimes: 1,
  guestUpload: 1,
  imageSearchModels: 2,
  imageSearchPage: 2,
  imageSearchResult: 4,
  sceneCrowdQueue: 1,
  sceneCrowdFlag: 1,
  sceneCrowdUsed: 1,
  sceneCrowdPending: 1,
  sceneCrowdIpq: 1,
  mediaAsset: 2,
  sitemap: 3,
  newsArticle: 3,
  newsList: 3,
  welcome: 1,
} as const

/** Name of a versioned cache payload. */
export type CacheVersionName = keyof typeof CACHE_VERSIONS
