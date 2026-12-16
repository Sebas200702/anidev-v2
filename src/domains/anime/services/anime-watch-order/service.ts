/**
 * Watch order of the franchise an anime belongs to.
 *
 * @module domains/anime/services/anime-watch-order/service
 */
import { mapWatchOrderEntries } from '@anime/mappers/anime-watch-order'
import { animeWatchOrderRepository } from '@anime/repositories/anime-watch-order'
import type { AnimeWatchOrderEntry } from '@anime/types'

export const animeWatchOrderService = {
  /**
   * Loads the sequel/prequel chain of an anime as numbered entries.
   *
   * @param malId - Title the viewer is on
   * @returns Entries in airing order, or `[]` when there is no order to show
   *
   * @remarks
   * `[]` covers a standalone title (a chain of one) and a current title
   * missing from its own chain (under the parental floor), so callers only
   * check for an empty list to hide the component.
   *
   * @throws {InfraError} On repository failure
   */
  async getWatchOrder(malId: number): Promise<AnimeWatchOrderEntry[]> {
    const rows = await animeWatchOrderRepository.getSequelChain(malId)
    if (rows.length < 2 || !rows.some((row) => row.malId === malId)) return []
    return mapWatchOrderEntries(rows, malId)
  },
}
