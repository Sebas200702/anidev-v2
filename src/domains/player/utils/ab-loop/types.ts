/**
 * Types of the A-B loop.
 *
 * @module domains/player/utils/ab-loop/types
 */

/** Loop markers in seconds; the loop runs once both exist. */
export interface AbLoop {
  a?: number
  b?: number
}
