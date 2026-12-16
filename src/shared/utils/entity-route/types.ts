/**
 * Types of the entity-page route helpers.
 *
 * @module shared/utils/entity-route/types
 */

/** Identifies one entity page: `/{section}/{malId}/{slug}`. */
export interface EntityRouteTarget {
  /** First path segment (`manga`, `studio`, `magazine`). */
  section: string
  malId: number
  slug: string
}

/** A tab as the page declares it (label and optional count). */
export interface EntityTabInput {
  id: string
  label: string
  count?: number
}

/** What a page route does with a request. */
export type EntityRouteResolution<T> =
  | { kind: 'ok'; data: T; tab: string; slug: string }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/** An entity loaded by a page route, with its canonical slug. */
export interface LoadedEntity<T> {
  data: T
  slug: string
}
