/**
 * Loader of the magazine page.
 *
 * @module domains/producer/utils/magazine-page/util
 */
import { producerMagazineService } from '@producer/services/producer-magazine'
import type { MagazinePage } from '@producer/services/producer-magazine'
import type { LoadedEntity } from '@utils/entity-route'

/**
 * Loads the page payload for the route.
 *
 * @param malId - MyAnimeList producer id
 * @returns The page with its canonical slug
 * @throws {DomainError} `PRODUCER_NOT_FOUND` when the id serializes no manga
 * @throws {InfraError} When the main source fails (the route renders a 503)
 */
export const loadMagazinePage = async (
  malId: number
): Promise<LoadedEntity<MagazinePage>> => {
  const { value } = await producerMagazineService.getMagazinePage(malId)
  return { data: value, slug: value.slug }
}
