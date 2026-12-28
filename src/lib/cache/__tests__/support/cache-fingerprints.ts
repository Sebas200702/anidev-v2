/**
 * Committed shape fingerprints of the guarded cache payloads.
 *
 * @module lib/cache/__tests__/support/cache-fingerprints
 */
import type { FingerprintEntry } from './shape-fingerprint'

/** `{ version, fingerprint }` per payload; see `cache-versions.test.ts`. */
export const CACHE_FINGERPRINTS: Record<string, FingerprintEntry> = {
  skipTimes: { version: 1, fingerprint: '6257be3cb1d2' },
  animeCharacters: { version: 4, fingerprint: '9cd4ad8a5efc' },
  animeDetails: { version: 4, fingerprint: 'b27780ddd614' },
  animeEpisodes: { version: 3, fingerprint: '9ffe6d384dbb' },
  animeEpisode: { version: 3, fingerprint: '361f185d0d31' },
  animeFeature: { version: 7, fingerprint: 'ccd0e3317260' },
  animeFull: { version: 8, fingerprint: 'fdc226164ba3' },
  animeLanding: { version: 4, fingerprint: '75e9a6e466e5' },
  animeCalendar: { version: 3, fingerprint: '9ed2e461bd76' },
  mangaCalendar: { version: 3, fingerprint: '8cea3c1a8dca' },
  animeList: { version: 6, fingerprint: '7cc82f98cca6' },
  animeStaff: { version: 3, fingerprint: 'ced1ec941619' },
  animeTimeline: { version: 2, fingerprint: '95dd94566755' },
  authArtwork: { version: 2, fingerprint: 'b326f4021948' },
  mangaDetail: { version: 3, fingerprint: '0034e9bc1392' },
  mangaFull: { version: 3, fingerprint: 'ed8a2236c81e' },
  mangaLanding: { version: 4, fingerprint: 'e22f7b186528' },
  mangaTicket: { version: 1, fingerprint: '17af95ca4e72' },
  mangaList: { version: 7, fingerprint: '26bde645d03e' },
  musicDetails: { version: 4, fingerprint: 'c404efbd9df6' },
  musicLanding: { version: 2, fingerprint: '7dafc4d62d5e' },
  musicList: { version: 8, fingerprint: '7ff975d3afcc' },
  searchLandingArt: { version: 3, fingerprint: '89829726781b' },
  searchAll: { version: 8, fingerprint: 'fe59ea964b35' },
  newsArticle: { version: 3, fingerprint: '2b5c4ee33d15' },
  newsList: { version: 3, fingerprint: 'b77cee3a8017' },
  sitemap: { version: 3, fingerprint: '6b475a19e051' },
  characterProfile: { version: 5, fingerprint: 'a76cab993be8' },
  personProfile: { version: 6, fingerprint: 'e09423efb5fc' },
  peopleMedia: { version: 4, fingerprint: '173a64434870' },
  artistDetail: { version: 12, fingerprint: '00cbd088975f' },
  artistMedia: { version: 3, fingerprint: '173a64434870' },
  producerMagazinePage: { version: 7, fingerprint: '183759e1a65c' },
  producerStudioPage: { version: 7, fingerprint: 'aba679309a12' },
  welcome: { version: 1, fingerprint: '42a808704851' },
}
