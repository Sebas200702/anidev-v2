/**
 * Sample payloads (built from committed fixtures) per guarded cache entry.
 *
 * @module lib/cache/__tests__/support/cache-payloads
 */
import {
  animeCardFixture,
  animeCharactersFixture,
  animeDetailsFixture,
  animeEpisodesFixture,
  animeFeatureFixture,
  animeLandingFixture,
  calendarCountsFixture,
  calendarSeasonFixture,
  calendarWeekFixture,
  animeFullFixture,
  animeStaffFixture,
  animeTimelineFixture,
} from '@anime/fixtures'
import { welcomePoolFixture } from '@search/fixtures/welcome'
import { newsArticleRowFixture, newsCardFixture } from '@news/fixtures'
import { musicLandingFixture } from '@music/fixtures/music-landing'
import {
  mangaLandingFixture,
  todayChaptersFixture,
} from '@manga/fixtures/manga-landing'
import { mangaCalendarFixture } from '@manga/fixtures/manga-calendar'
import type { AuthArtworkSlide } from '@auth/mappers/auth-artwork'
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
import { artistDetailFixture } from '@music/fixtures/artist-detail'
import {
  characterProfileFixture,
  personProfileFixture,
} from '@people/showcase/fixtures-profile'
import { mediaItemsFixture } from '@people/showcase/fixtures-media'
import { magazinePageFixture } from '@producer/showcase/fixtures-magazine'
import { studioPageFixture } from '@producer/showcase/fixtures-studio'
import type { CacheVersionName } from '@lib/cache/versions'

/** Every optional field set, so the guard sees the whole shape. */
const authArtworkSlide: Required<AuthArtworkSlide> = {
  title: 'Shingeki no Kyojin',
  titleEnglish: 'Attack on Titan',
  titleJapanese: '進撃の巨人',
  href: '/anime/16498/shingeki-no-kyojin',
  bannerUrl: '/media/anime/16498/banner/large/1',
  posterUrl: '/media/anime/16498/poster/small?w=152',
  score: '8.55',
  season: 'Spring 2013',
}

const episodeRelease = {
  airsAt: '1998-10-23T09:00:00.000Z',
  isEstimated: false,
  isDayKnown: true,
  isTimeKnown: true,
}

/** Payload per versioned cache that has a committed fixture. */
export const GUARDED_PAYLOADS: Partial<Record<CacheVersionName, unknown>> = {
  searchLandingArt: ['/media/anime/1/poster/small'],
  sitemap: {
    layout: { boundaries: [1], hasTail: true },
    rows: [{ id: 1, name: 'Berserk' }],
  },
  animeFull: animeFullFixture,
  newsArticle: newsArticleRowFixture,
  newsList: { items: [newsCardFixture], total: 1 },
  welcome: welcomePoolFixture,
  skipTimes: [{ kind: 'Opening', startSeconds: 0, endSeconds: 90 }],
  animeCharacters: animeCharactersFixture,
  animeStaff: animeStaffFixture,
  animeList: animeCardFixture,
  animeDetails: animeDetailsFixture,
  animeEpisodes: {
    list: [{ ...animeEpisodesFixture.list[0], release: episodeRelease }],
    total: 1,
  },
  animeEpisode: {
    ...animeEpisodesFixture.list[0],
    release: episodeRelease,
    synopsis: 'Tijuana.',
    playback: { sub: [], dub: [], subtitles: [], languages: [] },
    playbackPending: false,
  },
  animeTimeline: animeTimelineFixture,
  authArtwork: [authArtworkSlide],
  animeFeature: { ...animeFeatureFixture, release: episodeRelease },
  musicLanding: musicLandingFixture,
  mangaLanding: { landing: mangaLandingFixture, today: todayChaptersFixture },
  mangaTicket: mangaLandingFixture.shelf,
  animeCalendar: {
    week: calendarWeekFixture,
    season: calendarSeasonFixture,
    counts: calendarCountsFixture,
  },
  mangaCalendar: mangaCalendarFixture,
  animeLanding: {
    landing: animeLandingFixture,
    feature: {
      feature: {
        malId: 1,
        title: 'Cowboy Bebop',
        type: 'TV',
        episodes: 26,
        studio: 'Sunrise',
        day: 5,
        bannerUrl: '/media/anime/1/banner',
      },
    },
    studio: { studio: 'Sunrise' },
  },
  musicList: musicCardFixture,
  musicDetails: musicDetailsFixture,
  mangaDetail: mangaDetailsFixture,
  mangaFull: mangaHeroFixture,
  mangaList: mangaCardFixture,
  // Keyed by catalog: an array is fingerprinted by its first element alone.
  searchAll: Object.fromEntries(
    searchAllGroupsFixture.map((group) => [group.type, group])
  ),
  characterProfile: characterProfileFixture,
  personProfile: personProfileFixture,
  peopleMedia: mediaItemsFixture(1),
  artistDetail: artistDetailFixture,
  artistMedia: mediaItemsFixture(1),
  producerStudioPage: studioPageFixture,
  producerMagazinePage: magazinePageFixture,
}

/** Versioned caches with no fixture yet: bump them by hand on any change. */
export const UNGUARDED: readonly CacheVersionName[] = [
  'mediaAsset',
  'animeMedia',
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
  'richTextLinks',
  'searchTrending',
  'searchPreview',
  'homeTrending',
  'searchFacetCounts',
  'searchPopularGenres',
  'catalogStats',
  'homeShelves',
  'searchProducers',
  'characterSearch',
  'characterBrowseCount',
  'personSearch',
  'characterAppearances',
  'personVoices',
  'personCredits',
  'personDecadeAnime',
  'personPositionCredits',
  'episodePlayback',
  'guestUpload',
]
