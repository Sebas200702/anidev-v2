/**
 * Cached lookup of the manga an anime adapts.
 *
 * @module domains/anime/services/anime-source-manga/service
 */
import { animeSourceMangaCache } from '@anime/cache/anime-source-manga'
import {
  animeSourceMangaRepository,
  type SourceManga,
} from '@anime/repositories/anime-source-manga'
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
   * @returns The manga MAL id and title, or `null` when the catalog has no
   * match
   * @throws {InfraError} On database failure
   */
  async findSourceManga(animeId: number): Promise<SourceManga | null> {
    const entry = await withCache({
      key: animeSourceMangaCache.key(animeId),
      getCache: () => animeSourceMangaCache.get(animeId),
      setCache: (_, value) => animeSourceMangaCache.set(animeId, value),
      compute: async () => {
        const manga = await animeSourceMangaRepository.findSourceManga(animeId)
        return { mangaId: manga?.malId ?? null, title: manga?.title }
      },
    })
    return entry.mangaId === null || entry.title === undefined
      ? null
      : { malId: entry.mangaId, title: entry.title }
  },
}
