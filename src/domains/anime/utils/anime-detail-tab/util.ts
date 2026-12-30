/**
 * Pure helpers for the detail-page tabs: parsing, URLs and availability.
 *
 * @module domains/anime/utils/anime-detail-tab/util
 * @remarks
 * Overview lives at `/anime/:malId/:slug`; every other tab at
 * `/anime/:malId/:slug/:tab`. The client swaps panels from
 * `/partials/anime/:malId/:slug/:tab` (overview included).
 */
import { splitLocalePath } from '@shared/i18n/path'
import {
  ANIME_DETAIL_TABS,
  ANIME_TAB_PARTIAL_PREFIX,
  DEFAULT_ANIME_DETAIL_TAB,
  DETAIL_CARD_GRID,
  PHONE_HIDE_CLASSES,
} from './constants'
import type { AnimeDetailTab, AnimeTabTarget, ItemSummary } from './types'

/**
 * Validates a raw route segment as a tab id.
 *
 * @param raw - The `:tab` route param
 * @returns The tab, or `undefined` for unknown or missing segments
 */
export const parseAnimeDetailTab = (
  raw: string | undefined
): AnimeDetailTab | undefined => ANIME_DETAIL_TABS.find((tab) => tab === raw)

/**
 * Detail base path; the slug is percent-encoded so titles with symbols such
 * as `Gintama°` produce a valid ASCII `Location` header and link.
 */
const buildAnimeBasePath = ({ malId, slug }: AnimeTabTarget): string =>
  `/anime/${malId}/${encodeURIComponent(slug)}`

/**
 * Canonical URL of a tab; overview maps to the bare detail URL.
 *
 * @example
 * ```typescript
 * buildAnimeTabHref({ malId: 1, slug: 'cowboy-bebop', tab: 'music' })
 * // → '/anime/1/cowboy-bebop/music'
 * ```
 */
export const buildAnimeTabHref = ({
  malId,
  slug,
  tab,
}: AnimeTabTarget & { tab: AnimeDetailTab }): string => {
  const base = buildAnimeBasePath({ malId, slug })
  return tab === DEFAULT_ANIME_DETAIL_TAB ? base : `${base}/${tab}`
}

/** URL of the partial that renders only a tab's panel. */
export const buildAnimeTabPartialHref = ({
  malId,
  slug,
  tab,
}: AnimeTabTarget & { tab: AnimeDetailTab }): string =>
  `${ANIME_TAB_PARTIAL_PREFIX}/${malId}/${encodeURIComponent(slug)}/${tab}`

/** Linear-time trailing-slash strip (a `/\/+$/` regex backtracks). */
const trimTrailingSlashes = (pathname: string) => {
  let end = pathname.length
  while (end > 0 && pathname[end - 1] === '/') end--
  return pathname.slice(0, end)
}

/**
 * Which tab of `target` a pathname points at.
 *
 * @param pathname - Link or location pathname
 * @returns The tab, or `undefined` for other pages, other anime, unknown tabs
 * and the non-canonical `/overview` segment
 */
export const matchAnimeTabHref = (
  pathname: string,
  target: AnimeTabTarget
): AnimeDetailTab | undefined => {
  const base = buildAnimeBasePath(target)
  const path = trimTrailingSlashes(splitLocalePath(pathname).path)
  if (path === base) return DEFAULT_ANIME_DETAIL_TAB
  if (!path.startsWith(`${base}/`)) return undefined
  const tab = parseAnimeDetailTab(path.slice(base.length + 1))
  return tab === DEFAULT_ANIME_DETAIL_TAB ? undefined : tab
}

/**
 * First `limit` items plus the total, for summary sections.
 *
 * @param limit - Items to keep; `undefined` keeps them all
 * @param phoneLimit - Items phones keep; cutting there also counts as more
 */
export const summarizeItems = <T>(
  items: T[],
  limit: number | undefined,
  phoneLimit?: number
): ItemSummary<T> => {
  const shown = limit === undefined ? items : items.slice(0, limit)
  const visible = Math.min(shown.length, phoneLimit ?? shown.length)
  return { shown, total: items.length, hasMore: items.length > visible }
}

/** Classes that hide, on phones, the list items past `limit`. */
export const getPhoneHideClass = (
  limit: keyof typeof PHONE_HIDE_CLASSES | undefined
): string => (limit ? PHONE_HIDE_CLASSES[limit] : '')

/**
 * Grid column classes for a card section; needs an `@container` ancestor.
 *
 * @param kind - `poster` (anime cards), `cast` (character cards) or `row`
 * (a summary of four)
 * @param isFull - Whether the section renders its full tab
 */
export const getDetailCardGrid = (
  kind: keyof typeof DETAIL_CARD_GRID,
  isFull: boolean
): string => DETAIL_CARD_GRID[kind][isFull ? 'full' : 'summary']

export * from './availability'
