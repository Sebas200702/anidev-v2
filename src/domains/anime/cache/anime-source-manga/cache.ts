/**
 * Redis cache for the manga an anime adapts.
 *
 * @module domains/anime/cache/anime-source-manga/cache
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Cached lookup result; `mangaId: null` remembers "no source manga". */
export interface AnimeSourceMangaEntry {
  mangaId: number | null
  title?: string
}

/**
 * Read/write access to the source-manga lookup of one anime.
 *
 * @remarks
 * **Key:** `anime:source-manga:v2:{malId}`. The entry wraps the id so a
 * negative result is a hit, not a miss.
 *
 * **TTL:** {@link CacheTtl.Long} (86400 s)
 */
export const animeSourceMangaCache = {
  /** Returns the cache key of one anime. */
  key(malId: number) {
    return `anime:source-manga:v${CACHE_VERSIONS.animeSourceManga}:${malId}`
  },

  /** Reads the entry, or `null` on a miss. */
  async get(malId: number): Promise<AnimeSourceMangaEntry | null> {
    return cacheGet<AnimeSourceMangaEntry>(this.key(malId))
  },

  /** Stores the entry for {@link CacheTtl.Long}. */
  async set(malId: number, value: AnimeSourceMangaEntry): Promise<void> {
    return cacheSet<AnimeSourceMangaEntry>(this.key(malId), value, {
      ttlSeconds: CacheTtl.Long,
    })
  },
}
