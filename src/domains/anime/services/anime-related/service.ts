/**
 * Poster cards for the works related to an anime.
 *
 * @module domains/anime/services/anime-related/service
 */
import { mapAnimeCard } from '@anime/mappers/anime-card'
import { animeRepository } from '@anime/repositories/anime'
import { animeRelatedCache } from '@anime/cache/anime-related'
import type { AnimeCard } from '@anime/types'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'

export const animeRelatedService = {
  /**
   * Loads card payloads for related anime ids.
   *
   * @param malIds - Related MyAnimeList ids, already deduplicated, in display order
   * @returns Cards in the order of `malIds`
   *
   * @remarks
   * The parental floor (adult ratings and genres) is applied by the repository
   * query, so adult titles never reach this service; it skips ids the catalog does not hold yet, since a relation can
   * point at a title that was never ingested.
   *
   * @throws {InfraError} On repository failure
   */
  async getRelatedCards(malIds: number[]): Promise<AnimeCard[]> {
    if (malIds.length === 0) return []
    const rows = await animeRepository.getManyAnimeByMalIds(malIds)
    const byId = new Map(rows.map((row) => [row.malId, row]))
    return malIds.flatMap((malId) => {
      const anime = byId.get(malId)
      if (!anime) return []
      return [mapAnimeCard({ anime })]
    })
  },
  /**
   * Cached variant of {@link animeRelatedService.getRelatedCards} for the
   * related list of one anime.
   *
   * @param animeMalId - Anime whose relations `malIds` came from (cache key)
   * @param malIds - Its related ids, deduplicated, in display order
   * @returns Cards in the order of `malIds`
   *
   * @remarks
   * **Cache:** `anime:related:{animeMalId}` ({@link CacheTtl.Medium}) wrapped
   * in {@link withStaleCache}: a recompute failure serves the stale copy.
   * The value never depends on the viewer (the parental floor is a fixed SQL
   * filter), so one entry serves everybody.
   *
   * @throws {InfraError} On repository failure with no stale copy
   *
   * @see {@link animeRelatedCache}
   */
  async getRelatedCardsFor(
    animeMalId: number,
    malIds: number[]
  ): Promise<AnimeCard[]> {
    const key = animeRelatedCache.key(animeMalId)
    const { value } = await withStaleCache<AnimeCard[]>({
      key,
      staleKey: `${key}:stale`,
      getCache: () => animeRelatedCache.get(animeMalId),
      getStaleCache: (staleKey) => cacheGet<AnimeCard[]>(staleKey),
      setCache: (_, cards) => animeRelatedCache.set(animeMalId, cards),
      setStaleCache: (staleKey, cards) =>
        cacheSet(staleKey, cards, { ttlSeconds: CacheTtl.Stale }),
      compute: () => animeRelatedService.getRelatedCards(malIds),
    })
    return value
  },
}
