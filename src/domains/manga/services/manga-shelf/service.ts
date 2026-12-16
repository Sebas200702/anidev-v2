/**
 * Home shelf of manga: a random genre (± era) over the manga list.
 *
 * @module domains/manga/services/manga-shelf/service
 * @remarks
 * Same flow as the anime shelf: {@link runRandomQuery} draws the theme and
 * {@link mangaListService} (validation + cache) loads the `popularity`-sorted
 * pool that each request samples.
 */
import { mangaListService } from '@manga/services/manga-service'
import type { MangaCard, MangaFiltersParams } from '@manga/types'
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

export const mangaShelfService = {
  /**
   * Draws and loads one manga shelf.
   *
   * @param random - Uniform source (default `Math.random`)
   * @param used - Themes taken by sibling manga shelves of the same page
   * @returns The shelf with its heading, View all link and sampled cards
   * @throws {InfraError} When the manga list cannot be loaded
   */
  async getShelf(
    random: RandomSource = Math.random,
    used?: Set<string>
  ): Promise<HomeShelf<MangaCard>> {
    const { drawn, items } = await runRandomQuery<
      MangaFiltersParams,
      MangaCard
    >(
      {
        base: { page: 1, limit: HOME_SHELF_POOL_SIZE, sort: 'popularity' },
        draws: [shelfGenreDraw(), shelfEraDraw()],
        fetch: async (params) =>
          (await mangaListService.getMangaListItems(params)).value,
        minItems: HOME_SHELF_MIN_ITEMS,
        take: HOME_SHELF_TAKE,
        used,
      },
      random
    )
    const { genre, yearFrom, yearTo } = drawn

    return {
      group: 'shelf',
      kind: 'manga',
      ...describeShelfTheme('manga', { genre, yearFrom, yearTo }),
      viewAllHref: buildSearchPath({
        type: 'manga',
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
