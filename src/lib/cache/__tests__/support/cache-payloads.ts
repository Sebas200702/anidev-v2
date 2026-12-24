/**
 * Sample payloads (built from committed fixtures) per guarded cache entry.
 *
 * @module lib/cache/__tests__/support/cache-payloads
 */
import {
  animeCardFixture,
  animeCharactersFixture,
  animeDetailsFixture,
  animeFeatureFixture,
  animeFullFixture,
  animeStaffFixture,
  animeTimelineFixture,
} from '@anime/fixtures'
import {
  mangaCardFixture,
  mangaDetailsFixture,
} from '@manga/__tests__/fixtures/manga-response-fixtures'
import {
  musicCardFixture,
  musicDetailsFixture,
} from '@music/__tests__/fixtures/music-response-fixtures'
import { mangaHeroFixture } from '@manga/showcase/fixtures'
import { searchAllGroupsFixture } from '@search/fixtures'
import type { CacheVersionName } from '@lib/cache/versions'

/** Payload per versioned cache that has a committed fixture. */
export const GUARDED_PAYLOADS: Partial<Record<CacheVersionName, unknown>> = {
  animeFull: animeFullFixture,
  animeCharacters: animeCharactersFixture,
  animeStaff: animeStaffFixture,
  animeList: animeCardFixture,
  animeDetails: animeDetailsFixture,
  animeTimeline: animeTimelineFixture,
  animeFeature: animeFeatureFixture,
  musicList: musicCardFixture,
  musicDetails: musicDetailsFixture,
  mangaDetail: mangaDetailsFixture,
  mangaFull: mangaHeroFixture,
  mangaList: mangaCardFixture,
  searchAll: searchAllGroupsFixture,
}

/** Versioned caches with no fixture yet: bump them by hand on any change. */
export const UNGUARDED: readonly CacheVersionName[] = [
  'imageSearchModels',
  'imageSearchPage',
  'imageSearchResult',
  'sceneCrowdQueue',
  'sceneCrowdFlag',
  'sceneCrowdUsed',
  'sceneCrowdPending',
  'sceneCrowdIpq',
  'sourceDuration',
  'profileGallery',
  'userAppearance',
  'queueNext',
  'queueSimilar',
  'animeCarousel',
  'animeSourceManga',
  'musicByAnime',
  'musicArtistSearch',
  'mangaRelated',
  'mangaPageList',
  'producerStudioPage',
  'producerMagazinePage',
  'richTextLinks',
  'searchTrending',
  'searchPreview',
  'homeTrending',
  'searchFacetCounts',
  'searchPopularGenres',
  'catalogStats',
  'searchProducers',
  'characterSearch',
  'characterBrowseCount',
  'personSearch',
  'characterProfile',
  'characterAppearances',
  'personVoices',
  'personCredits',
  'personDecadeAnime',
  'personPositionCredits',
  'artistDetail',
  'episodePlayback',
  'guestUpload',
]
