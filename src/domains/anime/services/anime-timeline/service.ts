/**
 * Timeline of the universe an anime belongs to.
 *
 * @module domains/anime/services/anime-timeline/service
 */
import { mapTimelineBranches } from '@anime/mappers/anime-timeline'
import { mapWatchOrderEntries } from '@anime/mappers/anime-watch-order'
import { animeTimelineRepository } from '@anime/repositories/anime-timeline'
import { animeWatchOrderRepository } from '@anime/repositories/anime-watch-order'
import type { AnimeTimeline } from '@anime/types'

const EMPTY: AnimeTimeline = { main: [], branches: [] }

export const animeTimelineService = {
  /**
   * Loads the sequel chain plus one-hop side stories and alternatives.
   *
   * @param malId - Title the viewer is on
   * @returns The timeline, or `{ main: [], branches: [] }` when there is
   * nothing to show
   *
   * @remarks
   * Empty when the current title is missing from its own chain (parental
   * floor) or when the chain has fewer than 2 titles and no branches.
   *
   * @throws {InfraError} On repository failure
   */
  async getTimeline(malId: number): Promise<AnimeTimeline> {
    const rows = await animeWatchOrderRepository.getSequelChain(malId)
    if (!rows.some((row) => row.malId === malId)) return EMPTY

    const chainIds = rows.map((row) => row.malId)
    const branchRows = await animeTimelineRepository.getBranches(chainIds)
    const branches = mapTimelineBranches(branchRows, new Set(chainIds))
    if (rows.length < 2 && branches.length === 0) return EMPTY

    return { main: mapWatchOrderEntries(rows, malId), branches }
  },
}
