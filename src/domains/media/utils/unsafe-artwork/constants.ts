/**
 * Stored artwork that must never be shown.
 *
 * @module domains/media/utils/unsafe-artwork/constants
 * @remarks
 * Reason: unsafe artwork. Listed by provider host and file name, so a row the
 * scraper stores again stays blocked. Do not open these files.
 */
import type { ProviderFileRule } from '@media/utils/provider-placeholder'

export const UNSAFE_ARTWORK_RULES: ReadonlyArray<ProviderFileRule> = [
  {
    host: 'thetvdb.com',
    files: new Set([
      '611c130a727cb.png',
      '611c130d7d6e0.png',
      '611c1311add8c.png',
    ]),
  },
]
