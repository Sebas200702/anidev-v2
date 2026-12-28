/**
 * Composition of every home section below the hero.
 *
 * @module domains/search/services/home-sections/service
 * @remarks
 * Loads the category shelves and the feature blocks (clear-art spotlight,
 * banner, trending dossier) and places them with {@link arrangeHomeOrder}: a
 * fixed order in which only the shelf of each place is drawn. Every
 * block draws its content per request; a block that fails or finds nothing
 * is left out instead of failing the page. Feature blocks skip the anime the
 * page already shows (the carousel slides, then the spotlight). The shelves are
 * the same for everybody, so visitors rotate through a few cached draws of
 * them ({@link homeShelvesCache}).
 */
import {
  animeFeatureService,
  type HomeFeatures,
} from '@anime/services/anime-feature'
import { singleFlight } from '@lib/cache/single-flight'
import {
  HOME_SHELF_VARIANTS,
  homeShelvesCache,
} from '@search/cache/home-shelves'
import { homeShelvesService } from '@search/services/home-shelves'
import { homeTrendingService } from '@search/services/home-trending'
import { arrangeHomeOrder } from '@search/utils/home-order'
import { HOME_SHELF_LAYOUT } from '@utils/home-shelf'
import { getHomeShelfSlotKey } from '@utils/home-sections'
import type { RandomSource } from '@utils/random'
import type { HomeSection } from './types'

/** One of the cached shelf draws; a draw missing a shelf is not kept. */
const loadShelves = (random: RandomSource) => {
  const slot = Math.floor(random() * HOME_SHELF_VARIANTS)
  return singleFlight(`search:home-shelves:${slot}`, () =>
    homeShelvesCache
      .with({
        shouldCache: (shelves) => shelves.length === HOME_SHELF_LAYOUT.length,
      })
      .wrap(slot, () => homeShelvesService.getShelves(random))
  )
}

/** Spotlight and banner (pools load concurrently), skipping `excludeIds`. */
const loadFeatures = async (
  excludeIds: Promise<number[]>,
  random: RandomSource
): Promise<HomeSection[]> => {
  const { spotlight, banner } = await animeFeatureService
    .getFeatures(random, await excludeIds)
    .catch(() => ({}) as HomeFeatures)
  return [
    ...(spotlight
      ? [{ group: 'spotlight' as const, key: 'spotlight', feature: spotlight }]
      : []),
    ...(banner
      ? [{ group: 'banner' as const, key: 'banner', feature: banner }]
      : []),
  ]
}

/** The trending dossier, or nothing when it fails or comes back empty. */
const loadDossier = async (): Promise<HomeSection[]> => {
  const entries = await homeTrendingService.getDossier().catch(() => [])
  return entries.length ? [{ group: 'dossier', key: 'dossier', entries }] : []
}

export const homeSectionsService = {
  /**
   * Draws, loads and orders the home sections (S14 order).
   *
   * @param excludeIds - Anime already on the page (carousel slides), or a
   * promise of them: shelves and dossier start at once, only the feature
   * picks wait for the ids
   * @param random - Uniform source (default `Math.random`)
   * @returns Sections in display order
   */
  async getSections(
    excludeIds: number[] | Promise<number[]> = [],
    random: RandomSource = Math.random
  ): Promise<HomeSection[]> {
    const [shelves, features, dossier] = await Promise.all([
      loadShelves(random),
      loadFeatures(Promise.resolve(excludeIds), random),
      loadDossier(),
    ])
    return arrangeHomeOrder<HomeSection>(
      [
        ...shelves.map((shelf) => ({
          group: 'shelf' as const,
          key: getHomeShelfSlotKey(shelf.slot),
          shelf,
        })),
        ...features,
        ...dossier,
      ],
      random
    )
  },
}
