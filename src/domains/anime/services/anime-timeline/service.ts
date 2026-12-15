/**
 * Timeline of the universe an anime belongs to.
 *
 * @module domains/anime/services/anime-timeline/service
 */
import {
  getStoryOrder,
  mapTimelineBranches,
} from '@anime/mappers/anime-timeline'
import { mapWatchOrderEntries } from '@anime/mappers/anime-watch-order'
import { animeTimelineRepository } from '@anime/repositories/anime-timeline'
import { animeWatchOrderRepository } from '@anime/repositories/anime-watch-order'
import type { AnimeTimeline, AnimeTimelineOrder } from '@anime/types'

const EMPTY: AnimeTimeline = {
  main: [],
  branches: [],
  order: { active: 'release', storyAvailable: false },
}

export const animeTimelineService = {
  /**
   * Loads the sequel chain plus one-hop side stories and alternatives.
   *
   * @param malId - Title the viewer is on
   * @param order - Requested order of the main path (default `release`)
   * @returns The timeline, or `{ main: [], branches: [] }` when there is
   * nothing to show
   *
   * @remarks
   * Empty when the current title is missing from its own chain (parental
   * floor) or when the chain has fewer than 2 titles and no branches.
   * `story` applies only when it differs from the release order; otherwise
   * the release order stays active.
   *
   * @throws {InfraError} On repository failure
   */
  async getTimeline(
    malId: number,
    order: AnimeTimelineOrder = 'release'
  ): Promise<AnimeTimeline> {
    const rows = await animeWatchOrderRepository.getSequelChain(malId)
    if (!rows.some((row) => row.malId === malId)) return EMPTY

    const chainIds = rows.map((row) => row.malId)
    const branchRows = await animeTimelineRepository.getBranches(chainIds)
    const branches = mapTimelineBranches(branchRows, new Set(chainIds))
    if (rows.length < 2 && branches.length === 0) return EMPTY

    const edges =
      rows.length >= 2
        ? await animeTimelineRepository.getStoryEdges(chainIds)
        : []
    const storyIds = getStoryOrder(chainIds, edges)
    const storyAvailable = storyIds.some((id, i) => id !== chainIds[i])
    const active = order === 'story' && storyAvailable ? 'story' : 'release'
    const byId = new Map(rows.map((row) => [row.malId, row]))
    const ordered =
      active === 'story' ? storyIds.flatMap((id) => byId.get(id) ?? []) : rows

    return {
      main: mapWatchOrderEntries(ordered, malId),
      branches,
      order: { active, storyAvailable },
    }
  },
}
