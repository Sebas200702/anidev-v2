/**
 * Composition of every home section below the hero.
 *
 * @module domains/search/services/home-sections/service
 * @remarks
 * Loads the category shelves and the feature blocks (clear-art spotlight,
 * banner, trending dossier), then shuffles their order with {@link arrangeHomeSections}. Every
 * block draws its content per request; a block that fails or finds nothing
 * is left out instead of failing the page. Feature blocks skip the anime the
 * page already shows (the carousel slides, then the spotlight).
 */
import { animeFeatureService } from '@anime/services/anime-feature'
import type { AnimeFeature } from '@anime/types'
import { homeShelvesService } from '@search/services/home-shelves'
import { homeTrendingService } from '@search/services/home-trending'
import { arrangeHomeSections } from '@utils/home-sections'
import type { RandomSource } from '@utils/random'
import type { HomeSection } from './types'

const getFeatureOrNothing = (
  kind: 'spotlight' | 'banner',
  random: RandomSource,
  excludeIds: number[]
): Promise<AnimeFeature | undefined> =>
  animeFeatureService
    .getFeature(kind, random, excludeIds)
    .catch(() => undefined)

/** Spotlight first, then a banner that skips the spotlight's anime too. */
const loadFeatures = async (
  excludeIds: number[],
  random: RandomSource
): Promise<HomeSection[]> => {
  const spotlight = await getFeatureOrNothing('spotlight', random, excludeIds)
  const banner = await getFeatureOrNothing('banner', random, [
    ...excludeIds,
    ...(spotlight ? [spotlight.malId] : []),
  ])
  return [
    ...(spotlight ? [{ group: 'spotlight' as const, feature: spotlight }] : []),
    ...(banner ? [{ group: 'banner' as const, feature: banner }] : []),
  ]
}

/** The trending dossier, or nothing when it fails or comes back empty. */
const loadDossier = async (): Promise<HomeSection[]> => {
  const entries = await homeTrendingService.getDossier().catch(() => [])
  return entries.length ? [{ group: 'dossier', entries }] : []
}

export const homeSectionsService = {
  /**
   * Draws, loads and orders the home sections.
   *
   * @param excludeIds - Anime already on the page (carousel slides)
   * @param random - Uniform source (default `Math.random`)
   * @returns Sections in display order
   */
  async getSections(
    excludeIds: number[] = [],
    random: RandomSource = Math.random
  ): Promise<HomeSection[]> {
    const [shelves, features, dossier] = await Promise.all([
      homeShelvesService.getShelves(random),
      loadFeatures(excludeIds, random),
      loadDossier(),
    ])
    return arrangeHomeSections<HomeSection>(
      [
        ...shelves.map((shelf) => ({ group: 'shelf' as const, shelf })),
        ...features,
        ...dossier,
      ],
      random
    )
  },
}
