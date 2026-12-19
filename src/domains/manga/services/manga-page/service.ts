/**
 * Printed-media page use case.
 *
 * @module domains/manga/services/manga-page/service
 */
import { animeRelatedService } from '@anime/services/anime-related'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mangaRelatedCache } from '@manga/cache/manga-detail'
import type { MangaRelatedSection } from '@manga/cache/manga-detail'
import { mapMangaGallery } from '@manga/mappers/manga-gallery'
import type { MangaGalleryItem } from '@manga/mappers/manga-gallery'
import { classifyMangaRelations } from '@manga/mappers/manga-related'
import { mapMangaCharacters, mapMangaStaff } from '@manga/mappers/manga-page'
import { mangaCatalogRepository } from '@manga/repositories/manga-catalog'
import { mangaRelatedRepository } from '@manga/repositories/manga-related'
import { mangaBackdropService } from '@manga/services/manga-backdrop'
import { mangaFullService } from '@manga/services/manga-full'
import { mangaMediaRepository } from '@media/repositories/manga-media'
import type { MangaFullDetails } from '@manga/types'
import type { MangaPage } from './types'

const NO_RELATED: MangaRelatedSection = { relatedAnime: [], relatedWorks: [] }

const loadMedia = async (malId: number): Promise<MangaGalleryItem[]> => {
  const [volumes, assets] = await Promise.all([
    mangaCatalogRepository.getVolumeCovers(malId),
    mangaMediaRepository.getMediaByMangaId(malId),
  ])
  return mapMangaGallery(malId, volumes, assets)
}

const loadRelated = async (
  full: MangaFullDetails
): Promise<MangaRelatedSection> => {
  const rows = await mangaRelatedRepository.getRelationRows(full.malId)
  const { animeIds, works } = classifyMangaRelations(
    full.titles.map(({ title }) => title),
    rows
  )
  return {
    relatedAnime: await animeRelatedService.getRelatedCards(animeIds),
    relatedWorks: works,
  }
}

/** Composes the printed-media page from the cached full payload. */
export const mangaPageService = {
  /**
   * Loads a work with its cast, staff and relations as the page shows them.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns `{ value, isStale }` — the page payload plus a stale flag
   * @throws {DomainError} `MANGA_NOT_FOUND` when the work does not exist
   * @throws {InfraError} On repository or cache failures of the main payload
   */
  async getMangaPage(mangaId: number): Promise<StaleResult<MangaPage>> {
    const { value: full, isStale } =
      await mangaFullService.getMangaFullByMalId(mangaId)
    // Publication and media do not depend on the relations: all three start
    // together, and only the backdrop waits for the related anime ids.
    const relatedRequest = mangaRelatedCache
      .wrapStale(mangaId, () => loadRelated(full))
      // Relations are secondary: a failure hides the section, not the page.
      .catch(() => ({ value: NO_RELATED }))
    const [{ value: related }, backdropUrl, publication, media] =
      await Promise.all([
        relatedRequest,
        relatedRequest.then(({ value }) =>
          mangaBackdropService.getWorkBackdropUrl(
            mangaId,
            value.relatedAnime.map(({ malId }) => malId)
          )
        ),
        // Secondary as well: a failure only hides the publication rows.
        mangaCatalogRepository.getPublication(mangaId).catch(() => undefined),
        loadMedia(mangaId).catch(() => []),
      ])
    return {
      value: {
        full,
        backdropUrl,
        characters: mapMangaCharacters(full.characters),
        staff: mapMangaStaff(full.staff),
        ...related,
        media,
        ...(publication ? { publication } : {}),
      },
      isStale,
    }
  },
}
