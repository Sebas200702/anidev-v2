/**
 * Story order of a franchise chain: topological sort of its Sequel/Prequel
 * edges, airing order as tiebreak.
 *
 * @module domains/anime/mappers/anime-timeline/story-order
 */
import type { TimelineStoryEdge } from '@anime/repositories/anime-timeline'

/**
 * Sorts a chain so every prequel comes before its sequels.
 *
 * @param releaseIds - Chain ids in airing (release) order
 * @param edges - Reciprocal `before -> after` edges; edges touching ids
 * outside the chain, self edges and duplicates are ignored
 * @returns Ids in story order. The release order itself when the edges
 * contradict each other (a cycle)
 *
 * @remarks
 * Kahn's algorithm that always takes the ready title with the lowest
 * airing index, so titles without constraints keep their airing order.
 *
 * @example
 * ```ts
 * // 2 (a prequel) aired after 1
 * getStoryOrder([1, 2, 3], [{ fromMalId: 2, toMalId: 1 }])
 * // [2, 1, 3]
 * ```
 */
export const getStoryOrder = (
  releaseIds: readonly number[],
  edges: readonly TimelineStoryEdge[]
): number[] => {
  const index = new Map(releaseIds.map((id, i) => [id, i]))
  const successors = new Map<number, Set<number>>()
  const indegree = new Map(releaseIds.map((id) => [id, 0]))

  for (const { fromMalId, toMalId } of edges) {
    if (fromMalId === toMalId) continue
    if (!index.has(fromMalId) || !index.has(toMalId)) continue
    const next = successors.get(fromMalId) ?? new Set<number>()
    if (next.has(toMalId)) continue
    next.add(toMalId)
    successors.set(fromMalId, next)
    indegree.set(toMalId, (indegree.get(toMalId) ?? 0) + 1)
  }

  const byRelease = (a: number, b: number) =>
    (index.get(a) ?? 0) - (index.get(b) ?? 0)
  const ready = releaseIds.filter((id) => indegree.get(id) === 0)
  const sorted: number[] = []
  while (ready.length > 0) {
    ready.sort(byRelease)
    const id = ready.shift() as number
    sorted.push(id)
    for (const next of successors.get(id) ?? []) {
      const left = (indegree.get(next) ?? 0) - 1
      indegree.set(next, left)
      if (left === 0) ready.push(next)
    }
  }
  return sorted.length === releaseIds.length ? sorted : [...releaseIds]
}
