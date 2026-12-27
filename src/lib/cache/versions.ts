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
  animeFull: 6,
  animeCharacters: 2,
  animeStaff: 2,
  animeList: 5,
  animeDetails: 2,
  animeEpisodes: 2,
  animeEpisode: 2,
  animeTimeline: 1,
  animeMedia: 2,
  animeCarousel: 4,
  animeFeature: 5,
  animeSourceManga: 2,
  animeLanding: 1,
  mangaLanding: 1,
  musicLanding: 1,
  animeCalendar: 2,
  mangaCalendar: 2,
  authArtwork: 1,
  musicByAnime: 3,
  musicList: 7,
  musicDetails: 3,
  musicArtistSearch: 5,
  mangaDetail: 2,
  mangaFull: 2,
  mangaRelated: 4,
  mangaList: 6,
  mangaPageList: 1,
  producerStudioPage: 6,
  producerMagazinePage: 6,
  richTextLinks: 1,
  searchAll: 6,
  searchTrending: 1,
  searchLandingArt: 2,
  searchPreview: 6,
  homeTrending: 7,
  searchFacetCounts: 2,
  searchPopularGenres: 1,
  catalogStats: 1,
  searchProducers: 6,
  characterSearch: 4,
  characterBrowseCount: 2,
  personSearch: 3,
  characterProfile: 4,
  characterAppearances: 3,
  personVoices: 3,
  personProfile: 3,
  personCredits: 3,
  peopleMedia: 2,
  personDecadeAnime: 3,
  personPositionCredits: 3,
  artistDetail: 10,
  artistMedia: 1,
  profileGallery: 1,
  userAppearance: 3,
  queueNext: 2,
  queueSimilar: 2,
  episodePlayback: 2,
  sourceDuration: 1,
  guestUpload: 1,
  imageSearchModels: 2,
  imageSearchPage: 1,
  imageSearchResult: 2,
  sceneCrowdQueue: 1,
  sceneCrowdFlag: 1,
  sceneCrowdUsed: 1,
  sceneCrowdPending: 1,
  sceneCrowdIpq: 1,
  mediaAsset: 1,
  sitemap: 2,
  newsArticle: 2,
  newsList: 2,
} as const

/** Name of a versioned cache payload. */
export type CacheVersionName = keyof typeof CACHE_VERSIONS
