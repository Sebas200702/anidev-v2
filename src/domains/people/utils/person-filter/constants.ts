/**
 * Where each person-page filter lives.
 *
 * @module domains/people/utils/person-filter/constants
 */

/**
 * Tab that lists the works behind each filter kind. A decade counts the anime
 * a person voices, so it belongs to Roles (a pure voice actor has no Credits
 * tab). Every position comes from the staff credits, so positions belong to
 * Credits.
 */
export const PERSON_FILTER_TAB = {
  decade: 'roles',
  position: 'credits',
} as const

/** What the total of each filter counts. */
export const PERSON_FILTER_NOUN = {
  decade: 'anime',
  position: 'works',
} as const

/** Longest position name accepted from the URL. */
export const MAX_POSITION_LENGTH = 80

/** Valid decade range (first year of the decade). */
export const FILTER_DECADE_RANGE = { min: 1900, max: 2090 } as const
