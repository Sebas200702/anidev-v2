/**
 * Paging helpers of the studio and magazine list tabs (`?page=`).
 *
 * @module domains/producer/utils/producer-pagination/util
 */

/** Query parameter holding the 1-based page. */
export const PAGE_QUERY_PARAM = 'page'

const PAGE_PATTERN = /^[1-9]\d{0,3}$/

/**
 * Reads the page from the query string.
 *
 * @param raw - `searchParams.get('page')`
 * @returns A page between 1 and 9999; `1` for anything missing or malformed
 */
export const parsePageParam = (raw: string | null): number =>
  raw !== null && PAGE_PATTERN.test(raw) ? Number(raw) : 1

/**
 * URL of a list page; the first page is the bare tab URL.
 *
 * @param path - Tab path without query (`/studio/2/kyoto-animation/anime`)
 * @param page - 1-based page
 */
export const buildPageHref = (path: string, page: number): string =>
  page <= 1 ? path : `${path}?${PAGE_QUERY_PARAM}=${page}`
