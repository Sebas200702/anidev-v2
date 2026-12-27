/**
 * Repeatable facts of an entity (occupations, awards, founders…).
 *
 * @module domains/people/utils/entity-facts/types
 */

/** One row of a fact table. */
export type FactRow = {
  kind: string
  value: string
  /** Wins of an award, as stored; read with `parseAwardDetails`. */
  details?: unknown
}

/** Values per kind, in display order. */
export type EntityFacts = Record<string, string[]>
