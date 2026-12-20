/**
 * Canonical-redirect target that keeps the visitor's query string.
 *
 * @module shared/utils/entity-route/redirect
 */

/**
 * Appends the request's query string to a canonical `location`, so tracking
 * and filter parameters (`?utm=x`, `?lang=es`) survive the 301.
 *
 * @param location - Canonical path from the route resolution
 * @param search - `Astro.url.search` (empty or starting with `?`)
 * @returns `location` unchanged when it already has a query or `search` is empty
 */
export const withRequestSearch = (location: string, search: string): string =>
  search && !location.includes('?') ? `${location}${search}` : location
