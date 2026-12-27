/**
 * Studio data of an Open Graph card.
 *
 * @module domains/producer/services/og-studio-card/service
 */
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { animeListService } from '@anime/services/anime-list'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildEntitySlug } from '@utils/entity-route'
import { producerStudioPageCache } from '@producer/cache/producer-cache'
import { PRODUCER_POPULAR_LIMIT, STUDIO_PAGE_ROLE } from '@producer/constants'
import { producerNotFound } from '@producer/errors'
import {
  formatEstablished,
  resolveProducerNames,
} from '@producer/mappers/producer-page'
import { producerDetailsRepository } from '@producer/repositories/producer-details'
import { producerLogoRepository } from '@producer/repositories/producer-logo'
import { producerNamesRepository } from '@producer/repositories/producer-names'
import { producerStudioStatsRepository } from '@producer/repositories/producer-studio-stats'
import type { StudioPage } from '@producer/services/producer-studio'

/**
 * Loads only what a card prints, as the same {@link StudioPage} shape the
 * page builds.
 *
 * @remarks A page visit leaves the page in Dragonfly; a hit there costs no
 * query. On a miss the card skips the per-year histogram, the top-genre
 * ranking and the page's aliases and about text (none is drawn): 2 queries
 * and the 2 ms genre aggregate less. The popular list and its backdrop use
 * the same cached getters as the page, with the same arguments.
 */
export const ogStudioCardService = {
  /**
   * @param malId - MyAnimeList producer id
   * @throws {ProducerNotFoundError} Unknown producer or no studio work
   * @throws {InfraError} When the database fails
   */
  async getCard(malId: number): Promise<StudioPage> {
    const cached = await producerStudioPageCache.get(malId)
    if (cached) return cached
    const [producer, names, summary] = await Promise.all([
      producerDetailsRepository.getProducer(malId),
      producerNamesRepository.getNames(malId),
      producerStudioStatsRepository.getSummary(malId),
    ])
    const [name] = resolveProducerNames(names).company
    if (!producer || !name || summary.anime === 0) {
      throw producerNotFound(malId)
    }
    const [hasLogo, popular] = await Promise.all([
      producerLogoRepository.hasLogo(malId),
      animeListService.getAnimeList({
        page: 1,
        limit: PRODUCER_POPULAR_LIMIT,
        sort: 'popularity',
        producer: String(malId),
        producerRole: STUDIO_PAGE_ROLE,
      }),
    ])
    return {
      malId,
      name,
      slug: buildEntitySlug(name),
      aliases: [],
      established: formatEstablished(producer.established),
      about: null,
      logoUrl: hasLogo
        ? buildMediaUrl({ entity: 'studio', type: 'logo', entity_id: malId })
        : null,
      country: null,
      nameNative: null,
      headquarters: null,
      facts: {},
      links: [],
      summary,
      media: [],
      perYear: [],
      topGenres: [],
      popular: popular.value.list,
      backdropUrl: await animeBackdropService.getBackdropUrl(
        popular.value.list.map(({ malId: animeId }) => animeId)
      ),
    }
  },
}
