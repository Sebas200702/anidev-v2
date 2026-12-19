/**
 * Read guards and links shared by the quick-search row mappers.
 *
 * @module domains/search/utils/search-rows/guards
 * @remarks
 * Shared code cannot import a domain, so the API card shapes are read
 * through these small guards instead of the domain types.
 */
import { QUICK_SEARCH_PAGE_TYPES } from './constants'
import type { QuickSearchScope } from './types'

/** An API card read field by field (shape unknown to shared code). */
export type Raw = Record<string, unknown>

/** Narrows an unknown value to a readable object. */
export const isRaw = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null

/** The value when it is a string, else `''`. */
export const text = (value: unknown): string =>
  typeof value === 'string' ? value : ''

/** The value when it is a positive number, else `undefined`. */
export const positive = (value: unknown): number | undefined =>
  typeof value === 'number' && value > 0 ? value : undefined

/** Joins the present facts with " · " (empty strings and 0 are dropped). */
export const joinMeta = (parts: (string | number | undefined)[]) =>
  parts
    .filter((part) => part !== undefined && part !== '' && part !== 0)
    .join(' · ')

/**
 * `/search?q=…&type=…` — the route redirects it to the composed URL. `all`
 * keeps every catalog; an unknown type falls back to anime.
 */
export const buildFullSearchHref = (
  q: string,
  type: QuickSearchScope
): string => {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  const isPageType = type === 'all' || QUICK_SEARCH_PAGE_TYPES.includes(type)
  params.set('type', isPageType ? type : 'anime')
  return `/search?${params.toString()}`
}
