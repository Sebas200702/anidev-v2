/**
 * Types of the generic random-query runner.
 *
 * @module shared/utils/random-query/types
 */

/**
 * One random choice: a list of param patches, one of which is merged over
 * the base params.
 *
 * @example
 * ```typescript
 * const era: RandomDraw<AnimeFiltersParams> = {
 *   options: [{ yearFrom: 2000, yearTo: 2012 }, { yearFrom: 2020 }],
 *   chance: 0.5,
 * }
 * ```
 */
export interface RandomDraw<P> {
  /** Candidate patches; each is a coherent set of params (e.g. a year range). */
  readonly options: readonly Partial<P>[]
  /** Probability the draw applies at all (default `1`). */
  readonly chance?: number
}

/**
 * How to draw, fetch and sample one randomised list over an existing service.
 *
 * @typeParam P - Params of the existing list service
 * @typeParam R - Item type the service returns
 */
export interface RandomQuerySpec<P, R> {
  /** Params every query keeps (limit, sort, …). */
  readonly base: P
  /** Draws applied in order; relaxation drops them from the last one back. */
  readonly draws: readonly RandomDraw<P>[]
  /** Calls the existing service (and its cache) with the merged params. */
  readonly fetch: (params: P) => Promise<R[]>
  /** Fewest items a query must return before a draw is dropped. */
  readonly minItems: number
  /** Items sampled from the fetched pool. */
  readonly take: number
  /**
   * Options already drawn by sibling queries (serialized patches); skipped
   * while unused ones remain, and updated with this query's picks.
   */
  readonly used?: Set<string>
}

/** Outcome of {@link runRandomQuery}. */
export interface RandomQueryResult<P, R> {
  /** Params the kept query ran with (base + drawn). */
  readonly params: P
  /** Patches that survived relaxation, merged (the theme of the list). */
  readonly drawn: Partial<P>
  /** Sampled items, in the service's order. */
  readonly items: R[]
}
