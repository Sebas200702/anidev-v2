/**
 * The catalog pool: popular anime, and those that are also manga and songs.
 *
 * @module domains/search/services/welcome/pool
 */
import { animeListService } from '@anime/services/anime-list'
import type { AnimeCard } from '@anime/types'
import type { WelcomePool, WelcomeWork } from '@search/types'
import { buildCatalogHref } from '@utils/entity-route'
import { findWork } from './work'

const CANDIDATES = 30
const WORKS = 9
/** Candidates looked up at once, to spare the database pool. */
const BATCH = 6

const findWorks = async (cards: AnimeCard[]): Promise<WelcomeWork[]> => {
  const works: WelcomeWork[] = []
  let failure: unknown
  for (let at = 0; at < cards.length && works.length < WORKS; at += BATCH) {
    const results = await Promise.allSettled(
      cards.slice(at, at + BATCH).map(findWork)
    )
    for (const result of results) {
      if (result.status === 'rejected') failure = result.reason
      else if (result.value) works.push(result.value)
    }
  }
  // An outage must not be cached as "no works".
  if (works.length === 0 && failure) throw failure
  return works.slice(0, WORKS)
}

/** @throws {InfraError} When the catalog cannot be read */
export const loadPool = async (): Promise<WelcomePool> => {
  const { value: cards } = await animeListService.getAnimeListItems({
    page: 1,
    limit: CANDIDATES,
    sort: 'popularity',
  })
  return {
    works: await findWorks(cards),
    posters: cards.map((card) => ({
      title: card.title,
      href: buildCatalogHref('anime', card.malId, card.title),
      posterUrl: card.imageUrl,
    })),
  }
}
