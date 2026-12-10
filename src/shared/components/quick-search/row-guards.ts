/**
 * Read guards and links shared by the quick-search row mappers.
 *
 * @module shared/components/quick-search/row-guards
 * @remarks
 * Shared code cannot import a domain, so the API card shapes are read
 * through these small guards instead of the domain types.
 */
import { QUICK_SEARCH_PAGE_TYPES } from './constants'
import type { QuickSearchType } from './types'

export type Raw = Record<string, unknown>

export const isRaw = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null

export const text = (value: unknown): string =>
  typeof value === 'string' ? value : ''

export const positive = (value: unknown): number | undefined =>
  typeof value === 'number' && value > 0 ? value : undefined

/** Joins the present facts with " · " (empty strings and 0 are dropped). */
export const joinMeta = (parts: (string | number | undefined)[]) =>
  parts
    .filter((part) => part !== undefined && part !== '' && part !== 0)
    .join(' · ')

/** `/search?q=…&type=…` — the route redirects it to the composed URL. */
export const buildFullSearchHref = (
  q: string,
  type: QuickSearchType
): string => {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  params.set('type', QUICK_SEARCH_PAGE_TYPES.includes(type) ? type : 'anime')
  return `/search?${params.toString()}`
}
