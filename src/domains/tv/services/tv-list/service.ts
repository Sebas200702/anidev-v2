/**
 * The list of the viewer, as rows of the TV.
 *
 * @module domains/tv/services/tv-list/service
 */
import { animeRelatedService } from '@anime/services/anime-related'
import type { Locale } from '@shared/i18n/locales'
import { mapTvCards } from '@tv/utils/card-data'
import { userListService } from '@user/services/user-list'

/** Titles drawn per status, newest first: a slow TV cannot hold them all. */
const TV_LIST_LIMIT = 40

export const tvListService = {
  /**
   * @param statuses - Statuses wanted, in page order
   * @returns The cards of each status, without the empty ones
   * @throws {InfraError} When the list cannot be read
   */
  async getByStatus<Status extends string>(
    userId: string,
    statuses: readonly Status[],
    locale?: Locale
  ) {
    const entries = (await userListService.list(userId)).toSorted((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    )
    const groups = statuses.map((status) => ({
      status,
      ids: entries
        .filter((entry) => entry.status === status)
        .slice(0, TV_LIST_LIMIT)
        .map(({ animeId }) => animeId),
    }))
    const cards = await animeRelatedService.getRelatedCards([
      ...new Set(groups.flatMap(({ ids }) => ids)),
    ])
    const byId = new Map(cards.map((card) => [card.malId, card]))
    return groups
      .map(({ status, ids }) => ({
        status,
        items: mapTvCards(
          'anime',
          ids.flatMap((id) => byId.get(id) ?? []),
          locale
        ),
      }))
      .filter(({ items }) => items.length > 0)
  },
}
