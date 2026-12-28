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

/**
 * Text of a credit card and row: the first position beside the year, the
 * other positions, and the whole line.
 *
 * @example
 * ```ts
 * getCreditLines({ positions: ['Theme Song, Performance'], year: 2026 })
 * // { head: 'Theme Song · 2026', rest: 'Performance', all: '…' }
 * ```
 */
export const getCreditLines = ({
  positions,
  year,
}: {
  positions: string[]
  year: number | null
}) => {
  const [first, ...others] = splitPositions(positions)
  const join = (parts: (string | number | null | undefined)[]) =>
    parts.filter(Boolean).join(' · ')
  return {
    head: join([first, year]),
    rest: others.join(' · '),
    all: join([first, ...others, year]),
  }
}
