/**
 * Anime character lists, key `anime:characters:v{N}:{malId}`.
 *
 * @module domains/anime/cache/anime-character/cache
 * @remarks Long TTL: cast and voice credits change rarely.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AnimeCharacter } from '@anime/types'

/** Cache of {@link AnimeCharacter} arrays. */
export const animeCharacterCache = defineCache<AnimeCharacter[]>({
  prefix: CacheKeyPrefix.AnimeCharacters,
  version: 'animeCharacters',
  ttl: CacheTtl.Long,
})
