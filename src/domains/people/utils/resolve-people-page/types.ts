/**
 * Types of the people-page resolver.
 *
 * @module domains/people/utils/resolve-people-page/types
 */

/** Raw route params of `/character/…` and `/staff/…`. */
export interface ResolveParams {
  malId: string | undefined
  slug?: string
  tab?: string
}

/** Discriminated SSR outcome of a character or person page. */
export type PeoplePageResolution<T, Tab extends string> =
  | { kind: 'ok'; profile: T; tab: Tab }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }
