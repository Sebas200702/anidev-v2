/**
 * Constants of the home trending dossier service.
 *
 * @module domains/search/services/home-trending/constants
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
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

/**
 * Cache key of the dossier: deterministic (same for every visitor), so one
 * entry serves the whole home.
 */
export const HOME_TRENDING_CACHE_KEY: string = CacheKeyPrefix.HomeTrending

/** The picks move with catalog statistics, which change slowly. */
export const HOME_TRENDING_CACHE_TTL = CacheTtl.Long
