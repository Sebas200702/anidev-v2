/**
 * Loader of the studio page.
 *
 * @module domains/producer/utils/studio-page/util
 */
import { producerStudioService } from '@producer/services/producer-studio'
import type { StudioPage } from '@producer/services/producer-studio'
import type { LoadedEntity } from '@utils/entity-route'

/**
 * Loads the page payload for the route.
 *
 * @param malId - MyAnimeList producer id
 * @returns The page with its canonical slug
 * @throws {DomainError} `PRODUCER_NOT_FOUND` when the id is not a studio
 * @throws {InfraError} When the main source fails (the route renders a 503)
 */
export const loadStudioPage = async (
  malId: number
): Promise<LoadedEntity<StudioPage>> => {
  const { value } = await producerStudioService.getStudioPage(malId)
  return { data: value, slug: value.slug }
}
