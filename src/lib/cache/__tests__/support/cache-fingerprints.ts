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
  animeEpisodes: { version: 2, fingerprint: '85b2b78768df' },
  animeEpisode: { version: 2, fingerprint: '9e6f22d2fc9b' },
  animeFeature: { version: 4, fingerprint: '206616255d84' },
  animeFull: { version: 6, fingerprint: 'fdc226164ba3' },
  animeLanding: { version: 1, fingerprint: 'ef904b98f8bd' },
  animeCalendar: { version: 1, fingerprint: '9ed2e461bd76' },
  mangaCalendar: { version: 1, fingerprint: '5e396b20a867' },
  animeList: { version: 5, fingerprint: '7cc82f98cca6' },
  animeStaff: { version: 2, fingerprint: 'ced1ec941619' },
  animeTimeline: { version: 1, fingerprint: '95dd94566755' },
  authArtwork: { version: 1, fingerprint: 'b326f4021948' },
  mangaDetail: { version: 2, fingerprint: '0034e9bc1392' },
  mangaFull: { version: 2, fingerprint: 'ed8a2236c81e' },
  mangaLanding: { version: 1, fingerprint: '29771914654e' },
  mangaList: { version: 6, fingerprint: '26bde645d03e' },
  musicDetails: { version: 2, fingerprint: '30700b6f4f44' },
  musicLanding: { version: 1, fingerprint: '7dafc4d62d5e' },
  musicList: { version: 7, fingerprint: '7ff975d3afcc' },
  searchAll: { version: 5, fingerprint: 'cd1c1e7d4aa5' },
  sitemap: { version: 2, fingerprint: '6b475a19e051' },
}
