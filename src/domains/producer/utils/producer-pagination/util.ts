/**
 * Paging helpers of the studio and magazine list tabs (`?page=`).
 *
 * @module domains/producer/utils/producer-pagination/util
 */

/** Query parameter holding the 1-based page. */
export const PAGE_QUERY_PARAM = 'page'

export { parsePageParam } from '@utils/page-param'

/**
 * URL of a list page; the first page is the bare tab URL.
 *
 * @param path - Tab path without query (`/studio/2/kyoto-animation/anime`)
 * @param page - 1-based page
 */
export const buildPageHref = (path: string, page: number): string =>
  page <= 1 ? path : `${path}?${PAGE_QUERY_PARAM}=${page}`
