/**
 * Types of the person page filter.
 *
 * @module domains/people/utils/person-filter/types
 */

/** What a Credits / Roles tab is narrowed to, read from the query string. */
export type PersonFilter =
  | { kind: 'decade'; decade: number }
  | { kind: 'position'; position: string }

/** Kind of a {@link PersonFilter}. */
export type PersonFilterKind = PersonFilter['kind']
