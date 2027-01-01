/**
 * The catalog of the TV, filtered.
 *
 * @module domains/tv/services/tv-explore/service
 */
import { animeListService } from '@anime/services/anime-list'
import { mangaListService } from '@manga/services/manga-list'
import { musicListService } from '@music/services/music-list'
import { SEARCH_ANIME_FORMATS, SEARCH_MANGA_FORMATS } from '@search/constants'
import { searchFacetsService } from '@search/services/search-facets'
import type { Locale } from '@shared/i18n/locales'
import {
  mapTvCards,
  type TvCardData,
  type TvCatalog,
} from '@tv/utils/card-data'
import { type ExploreQuery, yearRange } from '@tv/utils/explore-query'

/** Cards per page: four rows of seven. */
export const TV_EXPLORE_PAGE = 28

/** Readers a manga can be for. */
export const TV_DEMOGRAPHICS = ['Shounen', 'Seinen', 'Shoujo', 'Josei'] as const

/** Genres offered: the ones with more titles. */
const GENRES = 18

const FORMATS: Record<TvCatalog, readonly string[]> = {
  anime: SEARCH_ANIME_FORMATS,
  manga: SEARCH_MANGA_FORMATS,
  music: ['OP', 'ED'],
}

export interface TvExplorePage {
  items: TvCardData[]
  total: number
}

const load = async (
  { catalog, genre, format, year, demo }: ExploreQuery,
  page: number,
  locale?: Locale
): Promise<TvExplorePage> => {
  const shared = {
    page,
    limit: TV_EXPLORE_PAGE,
    sort: 'popularity',
    type: format,
    ...yearRange(year),
  } as const
  if (catalog === 'music') {
    const { value } = await musicListService.getMusicList(shared)
    return { items: mapTvCards('music', value.list), total: value.total }
  }
  if (catalog === 'manga') {
    const { value } = await mangaListService.getMangaList({
      ...shared,
      genre,
      demographic: demo,
    })
    return {
      items: mapTvCards('manga', value.list, locale),
      total: value.total,
    }
  }
  const { value } = await animeListService.getAnimeList({ ...shared, genre })
  return { items: mapTvCards('anime', value.list, locale), total: value.total }
}

export const tvExploreService = {
  /** Formats and genres to choose from; songs have no genre. */
  async getOptions(
    catalog: TvCatalog
  ): Promise<{ formats: readonly string[]; genres: string[] }> {
    const genres =
      catalog === 'music'
        ? []
        : await searchFacetsService.listPopularGenres(GENRES)
    return { formats: FORMATS[catalog], genres: genres.map(({ name }) => name) }
  },

  /**
   * The most popular titles that pass the filters.
   *
   * @throws {InfraError} When the catalog cannot be read
   */
  async getPage(
    query: ExploreQuery,
    page: number,
    locale?: Locale
  ): Promise<TvExplorePage> {
    // An address written by hand may name a format of another catalog.
    const isKnown = FORMATS[query.catalog].includes(query.format ?? '')
    return load(
      { ...query, format: isKnown ? query.format : undefined },
      page,
      locale
    )
  },
}
