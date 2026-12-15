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
  animeFeature: { version: 2, fingerprint: '23788cb31078' },
  animeFull: { version: 6, fingerprint: 'fdc226164ba3' },
  animeList: { version: 3, fingerprint: '826b7b3492cf' },
  animeStaff: { version: 2, fingerprint: 'ced1ec941619' },
  animeTimeline: { version: 1, fingerprint: '95dd94566755' },
  mangaDetail: { version: 2, fingerprint: '0034e9bc1392' },
  mangaFull: { version: 2, fingerprint: 'ed8a2236c81e' },
  mangaList: { version: 3, fingerprint: '26bde645d03e' },
  musicDetails: { version: 2, fingerprint: '30700b6f4f44' },
  musicList: { version: 4, fingerprint: '4059676aceb6' },
  searchAll: { version: 1, fingerprint: '427c1f5ba9d7' },
}
