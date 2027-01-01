/**
 * Loads the TV home.
 *
 * @module domains/tv/services/tv-home/service
 */
import { animeCarouselService } from '@anime/services/anime-carousel'
import { animeListService } from '@anime/services/anime-list'
import type { AnimeFiltersParams } from '@anime/types'
import type { Locale } from '@shared/i18n/locales'
import { loadPopular } from '@tv/services/tv-search'
import { mapTvCards, type TvCatalog } from '@tv/utils/card-data'
import { logger } from '@utils/logger-util'
import { TV_GENRE_RAILS, TV_RAIL_LIMIT } from './constants'
import type { TvHome, TvHomeRail, TvHomeRequest } from './types'

/** A rail that fails is left out: the others are still worth showing. */
const quietly = async <T>(name: string, load: Promise<T>): Promise<T | null> =>
  load.catch((error: unknown) => {
    logger.warn({ err: error, name }, 'tv home: a block did not load')
    return null
  })

const loadRail = async (
  title: string,
  filters: Partial<AnimeFiltersParams>,
  locale?: Locale
): Promise<TvHomeRail | null> => {
  const result = await quietly(
    title,
    animeListService.getAnimeList({ page: 1, limit: TV_RAIL_LIMIT, ...filters })
  )
  return (
    result && { title, items: mapTvCards('anime', result.value.list, locale) }
  )
}

/** What is popular in another catalog. */
const loadOther = async (
  title: string,
  catalog: TvCatalog,
  locale?: Locale
): Promise<TvHomeRail | null> => {
  const items = await quietly(title, loadPopular(catalog, locale))
  return items && { title, items }
}

export const tvHomeService = {
  /**
   * Everything the TV home shows, except what to continue: that belongs to the
   * viewer and is filled in the browser.
   *
   * @param request - The season on air and the language of the numbers
   * @returns The featured anime and the rails that have cards; never throws
   * for a catalog failure, so an empty result means nothing could be loaded
   */
  async getHome({ season, locale }: TvHomeRequest): Promise<TvHome> {
    const [carousel, ...rails] = await Promise.all([
      quietly('featured', animeCarouselService.getCarousel()),
      loadRail(
        'Airing this season',
        {
          season: season.name.toLowerCase(),
          year: season.year,
          sort: 'popularity',
        },
        locale
      ),
      loadRail('Most popular', { sort: 'popularity' }, locale),
      loadOther('Popular manga', 'manga', locale),
      loadOther('Popular music', 'music', locale),
      loadRail('Top rated', { sort: 'score' }, locale),
      ...TV_GENRE_RAILS.map(({ genre, title }) =>
        loadRail(title, { genre: [genre], sort: 'popularity' }, locale)
      ),
    ])
    return {
      featured: carousel?.items[0] ?? null,
      rails: rails.filter(
        (rail): rail is TvHomeRail => rail !== null && rail.items.length > 0
      ),
    }
  },
}
