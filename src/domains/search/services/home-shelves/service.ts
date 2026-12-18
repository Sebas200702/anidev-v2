/**
 * Composition of the home category shelves.
 *
 * @module domains/search/services/home-shelves/service
 * @remarks
 * Loads one shelf per {@link HOME_SHELF_LAYOUT} entry in parallel. Shelves of
 * the same catalog share a `used` set so they draw different themes (the
 * draw happens before the first await, so sharing works across the parallel
 * calls). A shelf that fails is dropped instead of failing the home page.
 */
import { animeShelfService } from '@anime/services/anime-shelf'
import { mangaShelfService } from '@manga/services/manga-shelf'
import { musicShelfService } from '@music/services/music-shelf'
import { HOME_SHELF_LAYOUT, type HomeShelfKind } from '@utils/home-shelf'
import type { RandomSource } from '@utils/random'
import type { AnyHomeShelf, LoadedHomeShelf } from './types'

const loaders: Record<
  HomeShelfKind,
  (random: RandomSource, used: Set<string>) => Promise<AnyHomeShelf>
> = {
  anime: (random, used) =>
    animeShelfService.getShelf(random, used) as Promise<AnyHomeShelf>,
  manga: (random, used) =>
    mangaShelfService.getShelf(random, used) as Promise<AnyHomeShelf>,
  music: (random, used) =>
    musicShelfService.getShelf(random, used) as Promise<AnyHomeShelf>,
}

export const homeShelvesService = {
  /**
   * Draws and loads every home shelf.
   *
   * @param random - Uniform source (default `Math.random`)
   * @returns The loaded shelves, in layout order, without empty or failed ones;
   * each carries its `slot` in the layout
   */
  async getShelves(
    random: RandomSource = Math.random
  ): Promise<LoadedHomeShelf[]> {
    const used = new Map<HomeShelfKind, Set<string>>()
    const getUsedSet = (kind: HomeShelfKind) =>
      used.get(kind) ?? used.set(kind, new Set()).get(kind) ?? new Set()

    const results = await Promise.allSettled(
      HOME_SHELF_LAYOUT.map((kind) => loaders[kind](random, getUsedSet(kind)))
    )
    return results.flatMap((result, slot) =>
      result.status === 'fulfilled' && result.value.items.length !== 0
        ? [{ ...result.value, slot }]
        : []
    )
  },
}
