/**
 * URL contract of the timeline order toggle (`?order=story`).
 *
 * @module domains/anime/utils/anime-timeline-order/util
 */
import type { AnimeTimelineOrder } from '@anime/types'

/** Query parameter that selects the order. */
export const TIMELINE_ORDER_PARAM = 'order'

/**
 * Validates the raw `order` query value; only `story` is honored.
 *
 * @example
 * ```ts
 * parseAnimeTimelineOrder('story') // 'story'
 * parseAnimeTimelineOrder('bogus') // 'release'
 * ```
 */
export const parseAnimeTimelineOrder = (
  raw: string | null | undefined
): AnimeTimelineOrder => (raw === 'story' ? 'story' : 'release')

/**
 * Appends the order to a tab URL; release (the default) stays bare.
 *
 * @param href - Tab URL without a query string
 */
export const withTimelineOrder = (
  href: string,
  order: AnimeTimelineOrder
): string =>
  order === 'story' ? `${href}?${TIMELINE_ORDER_PARAM}=story` : href
