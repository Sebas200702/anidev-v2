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
  animeTimeline: 1,
  animeCarousel: 2,
  animeFeature: 3,
  animeSourceManga: 2,
  musicByAnime: 3,
  musicList: 6,
  musicDetails: 2,
  musicArtistSearch: 3,
  mangaDetail: 2,
  mangaFull: 2,
  mangaRelated: 2,
  mangaList: 4,
  mangaPageList: 1,
  producerStudioPage: 3,
  producerMagazinePage: 2,
  richTextLinks: 1,
  searchAll: 4,
  searchTrending: 1,
  searchPreview: 3,
  homeTrending: 3,
  searchFacetCounts: 1,
  catalogStats: 1,
  searchProducers: 4,
  characterSearch: 4,
  characterBrowseCount: 2,
  personSearch: 3,
  characterProfile: 2,
  characterAppearances: 2,
  personVoices: 2,
  personCredits: 2,
  personDecadeAnime: 2,
  personPositionCredits: 2,
  artistDetail: 4,
  profileGallery: 1,
  userAppearance: 3,
  queueNext: 2,
  queueSimilar: 2,
} as const

/** Name of a versioned cache payload. */
export type CacheVersionName = keyof typeof CACHE_VERSIONS
