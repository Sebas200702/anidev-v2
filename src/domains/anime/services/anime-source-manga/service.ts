/**
 * Cached lookup of the manga an anime adapts.
 *
 * @module domains/anime/services/anime-source-manga/service
 */
import { animeSourceMangaCache } from '@anime/cache/anime-source-manga'
import { animeSourceMangaRepository } from '@anime/repositories/anime-source-manga'
import { withCache } from '@lib/cache'

/**
 * Read-through cache over {@link animeSourceMangaRepository}.
 *
 * @remarks
 * A missing source manga is cached too, so anime without one stop querying
 * the database. Failures are not cached.
 */
export const animeSourceMangaService = {
  /**
   * @param animeId - MyAnimeList anime id
   * @returns The manga MAL id, or `null` when the catalog has no match
   * @throws {InfraError} On database failure
   */
  async findSourceMangaId(animeId: number): Promise<number | null> {
    const entry = await withCache({
      key: animeSourceMangaCache.key(animeId),
      getCache: () => animeSourceMangaCache.get(animeId),
      setCache: (_, value) => animeSourceMangaCache.set(animeId, value),
      compute: async () => ({
        mangaId: await animeSourceMangaRepository.findSourceMangaId(animeId),
      }),
    })
    return entry.mangaId
  },
}
