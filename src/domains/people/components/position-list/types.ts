/**
 * Types of the positions list.
 *
 * @module domains/people/components/position-list/types
 */

/** One position held (`Director`) and in how many works. */
export interface PositionItem {
  name: string
  count: number
  /** Makes the row a link (the works behind it). */
  href?: string
}
