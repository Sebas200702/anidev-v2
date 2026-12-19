/**
 * Constants of the home trending dossier service.
 *
 * @module domains/search/services/home-trending/constants
 */
import type { TrendingKind } from '@search/mappers/home-trending'

/** Catalogs of the dossier, in switcher order. */
export const HOME_TRENDING_KINDS: readonly TrendingKind[] = [
  'anime',
  'manga',
  'character',
  'music',
  'artist',
  'studio',
  'magazine',
  'staff',
]
