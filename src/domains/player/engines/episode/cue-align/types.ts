/**
 * Result of comparing the cue times of two cuts of an episode.
 *
 * @module domains/player/engines/episode/cue-align/types
 * @remarks
 * A shift is what to add to a time of the candidate cut to get the same
 * moment on the reference cut.
 */

/** Part of the candidate cut, from `from` until the next stretch. */
export interface Stretch {
  /** Start on the candidate timeline, in seconds. */
  from: number
  shift: number
}

/** How the candidate cut relates to the reference one. */
export type Alignment =
  /** Another episode, or nothing reliable to move it by. */
  | { kind: 'different' }
  | { kind: 'constant'; shift: number }
  | { kind: 'piecewise'; stretches: Stretch[] }
