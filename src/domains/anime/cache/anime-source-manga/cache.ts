/**
 * Redis cache for the manga an anime adapts.
 *
 * @module domains/anime/cache/anime-source-manga/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'

/** Source manga of an anime; `mangaId: null` records "no source manga". */
export interface AnimeSourceMangaEntry {
  mangaId: number | null
  title?: string
}

/** Cache of {@link AnimeSourceMangaEntry}, key `anime:source-manga:v{N}:{malId}`. */
export const animeSourceMangaCache = defineCache<AnimeSourceMangaEntry>({
  prefix: 'anime:source-manga',
  version: 'animeSourceManga',
  ttl: CacheTtl.Long,
})
