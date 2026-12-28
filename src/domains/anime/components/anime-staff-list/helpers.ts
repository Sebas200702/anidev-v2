/**
 * Text of the staff card and row.
 *
 * @module domains/anime/components/anime-staff-list/helpers
 */
import { splitPositions } from '@people/components/credit-row/helpers'

/**
 * The first position, then the second with `+N` for the ones past it.
 *
 * @example getPositionLines(['Theme Song', 'Composition', 'Lyrics'])
 * // ['Theme Song', 'Composition +1']
 */
export const getPositionLines = (positions: string[]): string[] => {
  const [first, second, ...rest] = splitPositions(positions)
  const next = second && rest.length ? `${second} +${rest.length}` : second
  return [first, next].filter((line): line is string => Boolean(line))
}
