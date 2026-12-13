/**
 * Banner of the manga and magazine pages.
 *
 * @module domains/manga/services/manga-backdrop/service
 */
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { buildMediaUrl } from '@media/mappers/media-url'
import { mangaBackdropRepository } from '@manga/repositories/manga-backdrop'
import { logger } from '@utils/logger-util'

const buildBannerUrl = (mangaId: number): string =>
  buildMediaUrl({ entity: 'manga', type: 'banner', entity_id: mangaId })

const findBannerUrl = async (
  mangaIds: number[]
): Promise<string | undefined> => {
  const mangaId = await mangaBackdropRepository.findBannerMangaId(mangaIds)
  return mangaId === undefined ? undefined : buildBannerUrl(mangaId)
}

/**
 * Picks the banner of printed-media pages. The backdrop is decorative, so a
 * failure degrades to `undefined` (plain hero).
 */
export const mangaBackdropService = {
  /**
   * Banner of one work: its own banner, else the best artwork of an anime
   * adaptation (the related anime) or of an anime with the same title.
   *
   * @param mangaId - MyAnimeList id of the work
   * @param relatedAnimeIds - Anime the page already classified as related
   * @returns A `/media` URL of an existing image, or `undefined`
   */
  async getWorkBackdropUrl(
    mangaId: number,
    relatedAnimeIds: number[]
  ): Promise<string | undefined> {
    try {
      const own = await findBannerUrl([mangaId])
      if (own) return own
      return await animeBackdropService.getScopedBackdropUrl(
        `manga:${mangaId}`,
        async () => [
          ...relatedAnimeIds,
          ...(await mangaBackdropRepository.findAnimeIdsByTitle([mangaId])),
        ]
      )
    } catch (error) {
      logger.warn({ err: error, mangaId }, 'manga backdrop unavailable')
      return undefined
    }
  },

  /**
   * Banner of a group of series (a magazine): the artwork of the anime that
   * adapts the most popular of them, else the banner of one of the series.
   *
   * @param scope - Stable cache key of the group (`magazine:1209`)
   * @param mangaIds - The group's series, most popular first
   * @returns A `/media` URL of an existing image, or `undefined`
   */
  async getSeriesBackdropUrl(
    scope: string,
    mangaIds: number[]
  ): Promise<string | undefined> {
    try {
      const adapted = await animeBackdropService.getScopedBackdropUrl(
        scope,
        () => mangaBackdropRepository.findAnimeIdsByTitle(mangaIds)
      )
      return adapted ?? (await findBannerUrl(mangaIds))
    } catch (error) {
      logger.warn({ err: error, scope }, 'series backdrop unavailable')
      return undefined
    }
  },
}
