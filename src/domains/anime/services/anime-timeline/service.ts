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
import { animeTimelineCache } from '@anime/cache/anime-timeline'
import type { AnimeTimelineData } from '@anime/cache/anime-timeline'
import { animeTimelineRepository } from '@anime/repositories/anime-timeline'
import { animeWatchOrderRepository } from '@anime/repositories/anime-watch-order'
import type { AnimeTimeline, AnimeTimelineOrder } from '@anime/types'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'

const EMPTY: AnimeTimeline = {
  main: [],
  branches: [],
  order: { active: 'release', storyAvailable: false },
}

/**
 * Loads the order-independent rows once per title.
 *
 * @remarks
 * Branches and story edges are independent, so they run in parallel (edges
 * only when the chain has 2+ titles). `chain` is `[]` when the title is
 * missing from its own chain.
 */
const loadTimelineData = async (malId: number): Promise<AnimeTimelineData> => {
  const chain = await animeWatchOrderRepository.getSequelChain(malId)
  if (!chain.some((row) => row.malId === malId)) {
    return { chain: [], branchRows: [], edges: [] }
  }
  const chainIds = chain.map((row) => row.malId)
  const [branchRows, edges] = await Promise.all([
    animeTimelineRepository.getBranches(chainIds),
    chain.length >= 2
      ? animeTimelineRepository.getStoryEdges(chainIds)
      : Promise.resolve([]),
  ])
  return { chain, branchRows, edges }
}

/**
 * Coordinates repositories, caching and ordering of a title's timeline.
 *
 * @remarks
 * **Cache:** `anime:timeline:v1:{malId}` holds the order-independent rows
 * ({@link AnimeTimelineData}) with {@link CacheTtl.Long} (86400 s), wrapped in
 * {@link withStaleCache}: a recompute failure serves the stale copy
 * ({@link CacheTtl.Stale}) when one exists. Staleness is invisible to the
 * caller, which only reads `value`. Release/story ordering and the
 * empty-timeline rules run in memory after the cache, so both `?order=`
 * values share one entry.
 *
 * @see {@link animeTimelineCache}
 */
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
   * @throws {InfraError} On repository failure with no stale copy
   */
  async getTimeline(
    malId: number,
    order: AnimeTimelineOrder = 'release'
  ): Promise<AnimeTimeline> {
    const { value } = await withStaleCache<AnimeTimelineData>({
      key: animeTimelineCache.key(malId),
      staleKey: `${animeTimelineCache.key(malId)}:stale`,
      getCache: () => animeTimelineCache.get(malId),
      getStaleCache: (key) => cacheGet<AnimeTimelineData>(key),
      setCache: (_, data) => animeTimelineCache.set(malId, data),
      setStaleCache: (key, data) =>
        cacheSet(key, data, { ttlSeconds: CacheTtl.Stale }),
      compute: () => loadTimelineData(malId),
    })
    const { chain: rows, branchRows, edges } = value
    if (rows.length === 0) return EMPTY

    const chainIds = rows.map((row) => row.malId)
    const branches = mapTimelineBranches(branchRows, new Set(chainIds))
    if (rows.length < 2 && branches.length === 0) return EMPTY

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
