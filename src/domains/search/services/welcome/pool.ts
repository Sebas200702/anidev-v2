/**
 * The catalog pool: popular anime, and those that are also manga and songs.
 *
 * @module domains/search/services/welcome/pool
 */
import { animeListService } from '@anime/services/anime-list'
import type { WelcomePool } from '@search/types'
import { buildCatalogHref } from '@utils/entity-route'
import { findWorks } from './works'

const CANDIDATES = 30
const WORKS = 9

/** @throws {InfraError} When the catalog cannot be read */
export const loadPool = async (): Promise<WelcomePool> => {
  const { value: cards } = await animeListService.getAnimeListItems({
    page: 1,
    limit: CANDIDATES,
    sort: 'popularity',
  })
  return {
    works: (await findWorks(cards)).slice(0, WORKS),
    posters: cards.map((card) => ({
      title: card.title,
      href: buildCatalogHref('anime', card.malId, card.title),
      posterUrl: card.imageUrl,
    })),
  }
}
