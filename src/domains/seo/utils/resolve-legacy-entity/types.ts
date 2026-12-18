/**
 * Types of the legacy entity path resolver.
 *
 * @module domains/seo/utils/resolve-legacy-entity/types
 */

/** Legacy first path segments that now 301 to a canonical entity page. */
export type LegacyEntityKind =
  | 'characters'
  | 'people'
  | 'artists'
  | 'producers'
  | 'studios'
  | 'magazines'
  | 'watch'

/** Outcome of a legacy path: permanent redirect, 404 or 503. */
export type LegacyEntityResolution =
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }
