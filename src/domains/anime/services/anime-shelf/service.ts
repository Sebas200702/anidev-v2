/**
 * Home shelf of anime: a random genre (± era) over the anime list.
 *
 * @module domains/anime/services/anime-shelf/service
 * @remarks
 * Draws the theme with {@link runRandomQuery} and fetches through
 * {@link animeListService} (its validation and cache), sorted by
 * `popularity` so the pool holds the theme's best-known titles; each request
 * samples a different subset of that pool.
 */
import { animeListService } from '@anime/services/anime-list'
import type { AnimeCard, AnimeFiltersParams } from '@anime/types'
import { buildSearchPath } from '@search/utils/search-url'
import {
  describeShelfTheme,
  HOME_SHELF_MIN_ITEMS,
  HOME_SHELF_POOL_SIZE,
  HOME_SHELF_TAKE,
  shelfEraDraw,
  shelfGenreDraw,
  type HomeShelf,
} from '@utils/home-shelf'
import type { RandomSource } from '@utils/random'
import { runRandomQuery } from '@utils/random-query'

/** Single genre name of the drawn params (shelves never draw lists). */
const getSingleGenre = (genre: AnimeFiltersParams['genre']) =>
  typeof genre === 'string' ? genre : undefined

export const animeShelfService = {
  /**
   * Draws and loads one anime shelf.
   *
   * @param random - Uniform source (default `Math.random`)
   * @param used - Themes taken by sibling anime shelves of the same page
   * @returns The shelf with its heading, View all link and sampled cards
   * @throws {InfraError} When the anime list cannot be loaded
   */
  async getShelf(
    random: RandomSource = Math.random,
    used?: Set<string>
  ): Promise<HomeShelf<AnimeCard>> {
    const { drawn, items } = await runRandomQuery<
      AnimeFiltersParams,
      AnimeCard
    >(
      {
        base: { page: 1, limit: HOME_SHELF_POOL_SIZE, sort: 'popularity' },
        draws: [shelfGenreDraw(), shelfEraDraw()],
        fetch: async (params) =>
          (await animeListService.getAnimeListItems(params)).value,
        minItems: HOME_SHELF_MIN_ITEMS,
        take: HOME_SHELF_TAKE,
        used,
      },
      random
    )
    const genre = getSingleGenre(drawn.genre)
    const { yearFrom, yearTo } = drawn

    return {
      group: 'shelf',
      kind: 'anime',
      ...describeShelfTheme('anime', { genre, yearFrom, yearTo }),
      viewAllHref: buildSearchPath({
        type: 'anime',
        genre: genre ? [genre] : [],
        status: [],
        format: [],
        yearFrom,
        yearTo,
        sort: 'popularity',
        page: 1,
      }),
      items,
    }
  },
}
