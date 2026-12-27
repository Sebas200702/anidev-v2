/**
 * Committed shape fingerprints of the guarded cache payloads.
 *
 * @module lib/cache/__tests__/support/cache-fingerprints
 */
import type { FingerprintEntry } from './shape-fingerprint'

/** `{ version, fingerprint }` per payload; see `cache-versions.test.ts`. */
export const CACHE_FINGERPRINTS: Record<string, FingerprintEntry> = {
  animeCharacters: { version: 2, fingerprint: '9cd4ad8a5efc' },
  animeDetails: { version: 2, fingerprint: 'b27780ddd614' },
  animeEpisodes: { version: 2, fingerprint: '9ffe6d384dbb' },
  animeEpisode: { version: 2, fingerprint: '361f185d0d31' },
  animeFeature: { version: 5, fingerprint: 'ccd0e3317260' },
  animeFull: { version: 6, fingerprint: 'fdc226164ba3' },
  animeLanding: { version: 1, fingerprint: 'ef904b98f8bd' },
  animeCalendar: { version: 2, fingerprint: '9ed2e461bd76' },
  mangaCalendar: { version: 2, fingerprint: '8cea3c1a8dca' },
  animeList: { version: 5, fingerprint: '7cc82f98cca6' },
  animeStaff: { version: 2, fingerprint: 'ced1ec941619' },
  animeTimeline: { version: 1, fingerprint: '95dd94566755' },
  authArtwork: { version: 1, fingerprint: 'b326f4021948' },
  mangaDetail: { version: 2, fingerprint: '0034e9bc1392' },
  mangaFull: { version: 2, fingerprint: 'ed8a2236c81e' },
  mangaLanding: { version: 1, fingerprint: '29771914654e' },
  mangaList: { version: 6, fingerprint: '26bde645d03e' },
  musicDetails: { version: 3, fingerprint: 'c404efbd9df6' },
  musicLanding: { version: 1, fingerprint: '7dafc4d62d5e' },
  musicList: { version: 7, fingerprint: '7ff975d3afcc' },
  searchLandingArt: { version: 2, fingerprint: '89829726781b' },
  searchAll: { version: 6, fingerprint: 'cd1c1e7d4aa5' },
  newsArticle: { version: 2, fingerprint: '2b5c4ee33d15' },
  newsList: { version: 2, fingerprint: 'b77cee3a8017' },
  sitemap: { version: 2, fingerprint: '6b475a19e051' },
  characterProfile: { version: 4, fingerprint: 'a76cab993be8' },
  personProfile: { version: 3, fingerprint: '1185507ca5b4' },
  peopleMedia: { version: 2, fingerprint: '173a64434870' },
  artistDetail: { version: 10, fingerprint: '00cbd088975f' },
  artistMedia: { version: 1, fingerprint: '173a64434870' },
  producerMagazinePage: { version: 6, fingerprint: '183759e1a65c' },
  producerStudioPage: { version: 6, fingerprint: 'aba679309a12' },
}
