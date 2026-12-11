/**
 * Constants of the home trending dossier service.
 *
 * @module domains/search/services/home-trending/constants
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { HOME_TRENDING_COMPANY_TOP } from '@search/repositories/home-trending/constants'
import type { TrendingKind } from './types'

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

/** Longest synopsis drawn from a character's `about`, ellipsis included. */
export const HOME_TRENDING_SYNOPSIS_MAX = 260

/** Separator of joined people names (`A & B`). */
export const HOME_TRENDING_NAMES_SEPARATOR = ' & '

/** Separator of joined work titles on the second line. */
export const HOME_TRENDING_TITLES_SEPARATOR = ' · '

/** `producer.established` placeholder MAL stores for an unknown date. */
export const HOME_TRENDING_UNKNOWN_DATE = 'Unknown'

/**
 * A line of `Label: value` facts (`__Height:__ 190 cm`) that opens many
 * character profiles; the synopsis skips paragraphs made only of them.
 */
export const HOME_TRENDING_FACT_LINE = /^[\s_*]*[^:\n.]{1,40}:/

/** Paragraph break of a MAL text. */
export const HOME_TRENDING_PARAGRAPH_BREAK = /\n\s*\n/

/** `eps 48-115` → `48-115`. */
export const HOME_TRENDING_EPISODES_PREFIX = /^eps?\.?\s*/i

/** Headline of the studio and magazine picks. */
export const HOME_TRENDING_IN_TOP_LABEL = `In top ${HOME_TRENDING_COMPANY_TOP}`

/** Magazine field: its series among the most popular manga. */
export const HOME_TRENDING_SERIES_IN_TOP_LABEL = `Series in top ${HOME_TRENDING_COMPANY_TOP}`

/** Headline of the staff pick: key credits on the most popular anime. */
export const HOME_TRENDING_STAFF_METRIC_LABEL = `Top-${HOME_TRENDING_COMPANY_TOP} credits`
