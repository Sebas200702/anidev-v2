/**
 * Magazine page use cases.
 *
 * @module domains/producer/services/producer-magazine/service
 * @remarks
 * A magazine page lists **only** manga serialized in it
 * (`manga_producer.role = 'serialization'`, {@link MAGAZINE_PAGE_ROLE}). The
 * `producer` table shares ids between anime companies and manga magazines
 * (`1209` = Studio A-CAT + Shounen Jump+), so the name is the title equal to
 * the `serialization` of a linked manga (see `producer-names/sql`). When the
 * id is shared, `producer.about`, `established` and the logo belong to the
 * anime company namesake, so none of them is exposed.
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mangaBackdropService } from '@manga/services/manga-backdrop'
import { mangaListService } from '@manga/services/manga-list'
import { mapMagazineGallery } from '@media/mappers/magazine-gallery'
import { buildMediaUrl } from '@media/mappers/media-url'
import { magazineMediaRepository } from '@media/repositories/magazine-media'
import { buildEntitySlug } from '@utils/entity-route'
import { producerMagazinePageCache } from '@producer/cache/producer-cache'
import {
  PRODUCER_POPULAR_LIMIT,
  PRODUCER_TOP_GENRES_LIMIT,
  PRODUCER_WORKS_PAGE_SIZE,
} from '@producer/constants'
import { producerNotFound } from '@producer/errors'
import {
  buildStatusSegments,
  resolveProducerNames,
} from '@producer/mappers/producer-page'
import { magazineDetailsRepository } from '@producer/repositories/magazine-details'
import { producerDetailsRepository } from '@producer/repositories/producer-details'
import { producerMagazineStatsRepository } from '@producer/repositories/producer-magazine-stats'
import { producerNamesRepository } from '@producer/repositories/producer-names'
import { loadMagazineExtras } from '@producer/services/producer-extras'
import { magazineIdentity } from './identity'
import type { MagazinePage, MagazineSeriesPage } from './types'

const loadMagazinePage = async (malId: number): Promise<MagazinePage> => {
  const [row, producer, names, statusCounts, logos] = await Promise.all([
    magazineDetailsRepository.getMagazine(malId),
    producerDetailsRepository.getProducer(malId),
    producerNamesRepository.getNames(malId),
    producerMagazineStatsRepository.getStatusCounts(malId),
    magazineMediaRepository.getMediaByMagazineId(malId),
  ])
  const { magazine, isAmbiguous } = resolveProducerNames(names)
  const name = row?.name ?? magazine[0]
  const series = statusCounts.reduce((sum, count) => sum + count.series, 0)
  if (!name || series === 0) throw producerNotFound(malId)

  const { website, ...identity } = magazineIdentity(
    row,
    producer,
    names,
    isAmbiguous
  )
  const [topGenres, popular, extras] = await Promise.all([
    producerMagazineStatsRepository.getTopGenres(
      malId,
      PRODUCER_TOP_GENRES_LIMIT
    ),
    mangaListService.getMangaList({
      page: 1,
      limit: PRODUCER_POPULAR_LIMIT,
      sort: 'popularity',
      magazine: String(malId),
    }),
    loadMagazineExtras(malId, website),
  ])
  return {
    malId,
    name,
    slug: buildEntitySlug(name),
    ...identity,
    ...extras,
    logoUrl: logos.length
      ? buildMediaUrl({ entity: 'magazine', type: 'logo', entity_id: malId })
      : null,
    media: mapMagazineGallery(malId, logos),
    series,
    segments: buildStatusSegments(statusCounts),
    topGenres,
    popular: popular.value.list,
    backdropUrl: await mangaBackdropService.getSeriesBackdropUrl(
      `magazine:${malId}`,
      popular.value.list.map(({ malId: mangaId }) => mangaId)
    ),
  }
}

/** Coordinates the cached magazine page and its paged series list. */
export const producerMagazineService = {
  /**
   * Loads everything the magazine page shows.
   *
   * @param malId - MyAnimeList producer id
   * @returns `{ value, isStale }`
   * @throws {DomainError} `PRODUCER_NOT_FOUND` when the id serializes no manga
   * @throws {InfraError} On database failure with no cached copy
   */
  getMagazinePage(malId: number): Promise<StaleResult<MagazinePage>> {
    return producerMagazinePageCache.wrapStale(malId, () =>
      loadMagazinePage(malId)
    )
  },

  /**
   * Lists one page of the magazine's series, most popular first.
   *
   * @param malId - MyAnimeList producer id
   * @param page - 1-based page
   * @returns The page, its total and the number of pages
   * @throws {InfraError} On database failure with no cached copy
   */
  async getSeriesPage(
    malId: number,
    page: number,
    size: number = PRODUCER_WORKS_PAGE_SIZE
  ): Promise<MagazineSeriesPage> {
    const { value } = await mangaListService.getMangaList({
      page,
      limit: size,
      sort: 'popularity',
      magazine: String(malId),
    })
    return {
      ...value,
      page,
      pageCount: Math.ceil(value.total / size),
    }
  },
}
