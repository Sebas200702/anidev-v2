/**
 * Lookup in the server's wanted ranges.
 *
 * @module domains/player/scene-contribute/wanted
 */
import type { WantedRange } from './types'

/** The wanted range containing `ms`, `undefined` when it is not wanted. */
export const findWanted = (
  wanted: readonly WantedRange[],
  ms: number
): WantedRange | undefined =>
  wanted.find((range) => ms >= range.startMs && ms <= range.endMs)
