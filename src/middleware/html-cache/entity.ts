/**
 * Entity detail pages and their day-long edge window.
 *
 * @module middleware/html-cache/entity
 */
import type { PublicCacheProfile } from '@http/public-cache'

/**
 * A detail page changes rarely and a deploy purges it, so the edge keeps it a
 * day. A release on the way cuts the window short (`releaseCacheControl`).
 */
export const ENTITY_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 60,
  edge: 86400,
  swr: 86400,
}

/**
 * A page missing a section because its load failed: retried soon, and never
 * served stale.
 */
export const DEGRADED_HTML_CACHE_PROFILE: PublicCacheProfile = {
  browser: 30,
  edge: 300,
  swr: 0,
}

/**
 * `/:section/:id/:slug[/:tab]` pages and the anime tab partials. Left out: the
 * anime `episodes` tab (and its partial), which lists what has just aired, and
 * manga, whose pages show the latest chapter and request the chapter refresh.
 * Episode pages are not detail pages.
 */
const ENTITY_PATHS = [
  /^\/(?:character|staff|studio|magazine|artist|music)\/\d+\/[^/]+(?:\/.*)?$/,
  /^\/anime\/\d+\/(?!episode\/)[^/]+(?:\/(?!episodes\/?$)[^/]+)?\/?$/,
  /^\/partials\/anime\/\d+\/[^/]+\/(?!episodes\/?$)[^/]+\/?$/,
]

/** @returns Whether `pathname` takes the day-long detail window */
export const isEntityPath = (pathname: string): boolean =>
  ENTITY_PATHS.some((pattern) => pattern.test(pathname))
