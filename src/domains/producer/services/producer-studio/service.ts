/**
 * Studio page use cases.
 *
 * @module domains/producer/services/producer-studio/service
 * @remarks
 * A studio page lists **only** anime credited with the `studio` role
 * ({@link STUDIO_PAGE_ROLE}). The `producer` table shares ids between anime
 * companies and manga magazines (`2` = Kyoto Animation + Young Animal), so
 * the name is the title that does *not* name a magazine (see
 * `producer-names/sql`), and an id with no such title or no studio credit is
 * not a studio (`404`). `about` and `established` describe the anime company
 * and are shown here only.
 */
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { animeListService } from '@anime/services/anime-list'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import { buildMediaUrl } from '@media/mappers/media-url'
import { producerMediaRepository } from '@media/repositories/producer-media'
import { formatCountry } from '@people/utils/profile-facts'
import { buildEntitySlug } from '@utils/entity-route'
import { producerStudioPageCache } from '@producer/cache/producer-cache'
import {
  PRODUCER_LOGO_MEDIA_TYPE,
  PRODUCER_POPULAR_LIMIT,
  PRODUCER_TOP_GENRES_LIMIT,
  PRODUCER_WORKS_PAGE_SIZE,
  STUDIO_PAGE_ROLE,
} from '@producer/constants'
import { producerNotFound } from '@producer/errors'
import {
  formatEstablished,
  resolveProducerNames,
} from '@producer/mappers/producer-page'
import { producerDetailsRepository } from '@producer/repositories/producer-details'
import { producerNamesRepository } from '@producer/repositories/producer-names'
import { producerStudioStatsRepository } from '@producer/repositories/producer-studio-stats'
import { loadProducerExtras } from '@producer/services/producer-extras'
import type { StudioAnimePage, StudioPage } from './types'

const studioAnimeQuery = (malId: number) =>
  ({ producer: String(malId), producerRole: STUDIO_PAGE_ROLE }) as const

const loadStudioPage = async (malId: number): Promise<StudioPage> => {
  const [producer, names, summary] = await Promise.all([
    producerDetailsRepository.getProducer(malId),
    producerNamesRepository.getNames(malId),
    producerStudioStatsRepository.getSummary(malId),
  ])
  const [name, ...aliases] = resolveProducerNames(names).company
  if (!producer || !name || summary.anime === 0) throw producerNotFound(malId)

  const [perYear, topGenres, logos, popular, extras] = await Promise.all([
    producerStudioStatsRepository.getAnimePerYear(malId),
    producerStudioStatsRepository.getTopGenres(
      malId,
      PRODUCER_TOP_GENRES_LIMIT
    ),
    producerMediaRepository.getMediaByEntityAndType({
      producerId: malId,
      mediaType: PRODUCER_LOGO_MEDIA_TYPE,
    }),
    animeListService.getAnimeList({
      page: 1,
      limit: PRODUCER_POPULAR_LIMIT,
      sort: 'popularity',
      ...studioAnimeQuery(malId),
    }),
    loadProducerExtras(malId, producer.website),
  ])
  return {
    malId,
    name,
    slug: buildEntitySlug(name),
    aliases,
    established: formatEstablished(producer.established),
    about: producer.about?.trim() || null,
    logoUrl: logos.length
      ? buildMediaUrl({ entity: 'studio', type: 'logo', entity_id: malId })
      : null,
    media: mapEntityGallery('studio', malId, logos),
    country: formatCountry(producer.country) || null,
    nameNative: producer.nameNative,
    headquarters: producer.headquarters,
    ...extras,
    summary,
    perYear,
    topGenres,
    popular: popular.value.list,
    backdropUrl: await animeBackdropService.getBackdropUrl(
      popular.value.list.map(({ malId: animeId }) => animeId)
    ),
  }
}

/** Coordinates the cached studio page and its paged anime list. */
export const producerStudioService = {
  /**
   * Loads everything the studio page shows.
   *
   * @param malId - MyAnimeList producer id
   * @returns `{ value, isStale }`
   * @throws {DomainError} `PRODUCER_NOT_FOUND` when the id is not a studio
   * @throws {InfraError} On database failure with no cached copy
   */
  getStudioPage(malId: number): Promise<StaleResult<StudioPage>> {
    return producerStudioPageCache.wrapStale(malId, () => loadStudioPage(malId))
  },

  /**
   * Lists one page of the studio's anime, newest first.
   *
   * @param malId - MyAnimeList producer id
   * @param page - 1-based page
   * @returns The page, its total and the number of pages
   * @throws {InfraError} On database failure with no cached copy
   */
  async getAnimePage(
    malId: number,
    page: number,
    size: number = PRODUCER_WORKS_PAGE_SIZE
  ): Promise<StudioAnimePage> {
    const { value } = await animeListService.getAnimeList({
      page,
      limit: size,
      sort: 'year',
      order: 'desc',
      ...studioAnimeQuery(malId),
    })
    return {
      ...value,
      page,
      pageCount: Math.ceil(value.total / size),
    }
  },
}
