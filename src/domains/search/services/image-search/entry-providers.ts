/**
 * Default catalog lookups of the LLM entry resolution (S23).
 *
 * @module domains/search/services/image-search/entry-providers
 */

import { animeRepository } from '@anime/repositories/anime'
import { animeCharacterMatchRepository } from '@search/repositories/anime-character-match'
import { animeFranchiseRepository } from '@search/repositories/anime-franchise'
import { imageHashRepository } from '@search/repositories/image-hash'
import type { EntryProviders } from './entry-resolve'

export type { EntryProviders } from './entry-resolve'

/** Production {@link EntryProviders}. */
export function defaultEntryProviders(): EntryProviders {
  return {
    franchiseComponents: animeFranchiseRepository.franchiseComponents,
    findAnimeByMalIds: animeRepository.getManyAnimeByMalIds,
    countCharacterMatches: animeCharacterMatchRepository.countCharacterMatches,
    nearestHashes: imageHashRepository.findNearestPerAnime,
  }
}
