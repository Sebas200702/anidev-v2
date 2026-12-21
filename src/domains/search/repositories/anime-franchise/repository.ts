/**
 * Franchise grouping of matched anime (S19) and franchise components of a
 * set of seeds (S23), both over one set-based reachability walk of
 * `anime_relation` (see `./walk`).
 *
 * @module domains/search/repositories/anime-franchise/repository
 */
import { dbError } from '@shared/errors/db-errors'
import { FRANCHISE_MAX_DEPTH, seedLinks, toComponents } from './components'
import { walkFranchise } from './walk'

export { FRANCHISE_MAX_ROWS } from './walk'

/** Repository for franchise grouping of anime ids. */
export const animeFranchiseRepository = {
  /**
   * Groups `malIds` into franchises: two ids share a group when franchise
   * relations (either direction, at most {@link FRANCHISE_MAX_DEPTH} hops,
   * through non-adult anime only) connect them. Adult or unknown ids are
   * dropped from the result. One query, seeded only with `malIds`; per-seed
   * reachability is resolved in code over the walked edges, so hop counts are
   * per seed.
   *
   * @returns Components of ids, sorted (ids inside, then by smallest id)
   * @throws {InfraError} On database failure or when the walk exceeds the row
   * cap (operation `ANIME_FRANCHISE_GROUPS`); the caller then degrades to one
   * group per anime
   */
  async groupByFranchise(malIds: number[]): Promise<number[][]> {
    if (malIds.length === 0) return []
    try {
      const { nodes, edges } = await walkFranchise(malIds)
      return toComponents(seedLinks(malIds, nodes, edges, FRANCHISE_MAX_DEPTH))
    } catch (error) {
      throw dbError('ANIME_FRANCHISE_GROUPS', undefined, error)
    }
  },

  /**
   * Every non-adult anime of the franchises of `malIds` (S23): the connected
   * components of the whole walked graph, seeds included, not only the
   * seeds. Deterministic order (ids sorted inside, components by smallest id).
   *
   * @throws {InfraError} On database failure or row cap (operation
   * `ANIME_FRANCHISE_MEMBERS`); the caller degrades to the seeds
   */
  async franchiseComponents(malIds: number[]): Promise<number[][]> {
    if (malIds.length === 0) return []
    try {
      const { nodes, edges } = await walkFranchise(malIds)
      return toComponents([
        ...nodes.map((n) => ({ seed: n, reached: n })),
        ...edges.map(([a, b]) => ({ seed: a, reached: b })),
      ])
    } catch (error) {
      throw dbError('ANIME_FRANCHISE_MEMBERS', undefined, error)
    }
  },
}
