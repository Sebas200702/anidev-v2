/**
 * Pure helpers of the credit row.
 *
 * @module domains/people/components/credit-row/helpers
 */

/**
 * Flattens the positions of one credit. The source joins several positions in
 * one text (`Director, Script`) and may hold the same one twice.
 *
 * @param positions - Raw `role` texts of the credit
 * @returns Each position once, in first-seen order
 *
 * @example
 * ```ts
 * splitPositions(['Director, Script', 'Script']) // ['Director', 'Script']
 * ```
 */
export const splitPositions = (positions: string[]): string[] => [
  ...new Set(
    positions.flatMap((text) =>
      text
        .split(',')
        .map((position) => position.trim())
        .filter(Boolean)
    )
  ),
]
