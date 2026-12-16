/**
 * Home shelf of anime themes: a random type (OP/ED) ± era over the music
 * list.
 *
 * @module domains/music/services/music-shelf/service
 * @remarks
 * {@link runRandomQuery} draws the theme and {@link musicListService}
 * (validation + cache) loads the pool sorted by the popularity of each
 * theme's anime; each request samples a different subset.
 */
import { musicListService } from '@music/services/music-list'
import type { MusicCard, MusicListFiltersParams } from '@music/types'
import { buildSearchPath } from '@search/utils/search-url'
import {
  describeShelfTheme,
  HOME_SHELF_FORMATS,
  HOME_SHELF_MIN_ITEMS,
  HOME_SHELF_POOL_SIZE,
  HOME_SHELF_TAKE,
  shelfEraDraw,
  type HomeShelf,
} from '@utils/home-shelf'
import type { RandomSource } from '@utils/random'
import { runRandomQuery } from '@utils/random-query'

/** Drawn `type`, when it is one of the shelf formats. */
const toFormat = (type: MusicListFiltersParams['type']) =>
  HOME_SHELF_FORMATS.find((format) => format === type)

export const musicShelfService = {
  /**
   * Draws and loads one music shelf.
   *
   * @param random - Uniform source (default `Math.random`)
   * @param used - Themes taken by sibling music shelves of the same page
   * @returns The shelf with its heading, View all link and sampled cards
   * @throws {InfraError} When the music list cannot be loaded
   */
  async getShelf(
    random: RandomSource = Math.random,
    used?: Set<string>
  ): Promise<HomeShelf<MusicCard>> {
    const { drawn, items } = await runRandomQuery<
      MusicListFiltersParams,
      MusicCard
    >(
      {
        base: { page: 1, limit: HOME_SHELF_POOL_SIZE, sort: 'popularity' },
        draws: [
          { options: HOME_SHELF_FORMATS.map((type) => ({ type })) },
          shelfEraDraw(),
        ],
        fetch: async (params) =>
          (await musicListService.getMusicListItems(params)).value,
        minItems: HOME_SHELF_MIN_ITEMS,
        take: HOME_SHELF_TAKE,
        used,
      },
      random
    )
    const format = toFormat(drawn.type)
    const { yearFrom, yearTo } = drawn

    return {
      group: 'shelf',
      kind: 'music',
      ...describeShelfTheme('music', { format, yearFrom, yearTo }),
      viewAllHref: buildSearchPath({
        type: 'music',
        genre: [],
        status: [],
        format: format ? [format] : [],
        yearFrom,
        yearTo,
        sort: 'popularity',
        page: 1,
      }),
      items,
    }
  },
}
