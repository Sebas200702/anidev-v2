/**
 * Loads the rails of the TV search: anime, manga and music at once.
 *
 * @module domains/tv/services/tv-search/service
 */
import { animeListService } from '@anime/services/anime-list'
import { mangaListService } from '@manga/services/manga-list'
import { musicListService } from '@music/services/music-list'
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants'
import { catalogSearchService } from '@search/services/catalog-search'
import type { Locale } from '@shared/i18n/locales'
import { TV_SEARCH_LIMIT } from '@tv/search/constants'
import {
  mapTvCards,
  TV_CATALOGS,
  type TvCardData,
  type TvCatalog,
} from '@tv/utils/card-data'
import { logger } from '@utils/logger-util'

export interface TvSearchRail {
  catalog: TvCatalog
  items: TvCardData[]
}

const POPULAR = {
  page: 1,
  limit: TV_SEARCH_LIMIT,
  sort: 'popularity',
} as const

/** The most popular titles of a catalog, shown before anything is typed. */
export const loadPopular = async (
  catalog: TvCatalog,
  locale?: Locale
): Promise<TvCardData[]> => {
  if (catalog === 'anime')
    return mapTvCards(
      catalog,
      (await animeListService.getAnimeList(POPULAR)).value.list,
      locale
    )
  return catalog === 'manga'
    ? mapTvCards(
        catalog,
        (await mangaListService.getMangaListItems(POPULAR)).value,
        locale
      )
    : mapTvCards(
        catalog,
        (await musicListService.getMusicListItems(POPULAR)).value
      )
}

const searchOne = async (
  catalog: TvCatalog,
  q: string,
  locale?: Locale
): Promise<TvCardData[]> => {
  const { value } = await catalogSearchService.search({
    q,
    type: catalog,
    page: 1,
    limit: TV_SEARCH_LIMIT,
  })
  if (value.type === 'anime') return mapTvCards('anime', value.list, locale)
  if (value.type === 'manga') return mapTvCards('manga', value.list, locale)
  return value.type === 'music' ? mapTvCards('music', value.list) : []
}

export const tvSearchService = {
  /**
   * One rail per catalog, in a fixed order, empty ones included.
   *
   * @param term - What was typed; too short a term shows what is popular
   * @returns Never throws: a catalog that fails is an empty rail
   */
  async getRails(term: string, locale?: Locale): Promise<TvSearchRail[]> {
    return Promise.all(
      TV_CATALOGS.map(async (catalog) => {
        const load =
          term.length < SEARCH_QUERY_MIN_LENGTH
            ? loadPopular(catalog, locale)
            : searchOne(catalog, term, locale)
        const items = await load.catch((error: unknown) => {
          logger.warn({ err: error, catalog }, 'tv search: a rail did not load')
          return []
        })
        return { catalog, items }
      })
    )
  },
}
