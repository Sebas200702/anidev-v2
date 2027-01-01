/**
 * Loads the TV home.
 *
 * @module domains/tv/services/tv-home/service
 */
import { animeCarouselService } from '@anime/services/anime-carousel'
import { animeListService } from '@anime/services/anime-list'
import type { AnimeFiltersParams } from '@anime/types'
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
  filters: Partial<AnimeFiltersParams>
): Promise<TvHomeRail | null> => {
  const result = await quietly(
    title,
    animeListService.getAnimeList({ page: 1, limit: TV_RAIL_LIMIT, ...filters })
  )
  return result && { title, items: result.value.list }
}

export const tvHomeService = {
  /**
   * Everything the TV home shows, except what to continue: that belongs to the
   * viewer and is filled in the browser.
   *
   * @param request - The season on air
   * @returns The featured anime and the rails that have cards; never throws
   * for a catalog failure, so an empty result means nothing could be loaded
   */
  async getHome({ season }: TvHomeRequest): Promise<TvHome> {
    const [carousel, ...rails] = await Promise.all([
      quietly('featured', animeCarouselService.getCarousel()),
      loadRail('Airing this season', {
        season: season.name.toLowerCase(),
        year: season.year,
        sort: 'popularity',
      }),
      loadRail('Most popular', { sort: 'popularity' }),
      loadRail('Top rated', { sort: 'score' }),
      ...TV_GENRE_RAILS.map(({ genre, title }) =>
        loadRail(title, { genre: [genre], sort: 'popularity' })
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
