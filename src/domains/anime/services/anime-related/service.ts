/**
 * Poster cards for the works related to an anime.
 *
 * @module domains/anime/services/anime-related/service
 */
import { mapAnimeCard } from '@anime/mappers/anime-card'
import { animeRepository } from '@anime/repositories/anime'
import type { AnimeCard } from '@anime/types'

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
}
