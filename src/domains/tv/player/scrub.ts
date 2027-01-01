/**
 * Seeking with the arrows of a remote.
 *
 * @module domains/tv/player/scrub
 * @remarks
 * Each press moves the target and the video only jumps once the viewer stops
 * (`SCRUB_COMMIT_MS`): a TV takes long to refill its buffer, so a jump per
 * press would stall. Holding the key speeds it up.
 */

/** Seconds of one press. */
export const SCRUB_STEP_S = 10

/** Silence after which the chosen position is applied. */
export const SCRUB_COMMIT_MS = 700

/** Repeats of a held key after which each step grows, and its new size. */
const RAMP = [
  { from: 24, step: 60 },
  { from: 10, step: 30 },
] as const

/** Seconds to move for the nth event of one press (0 is the press itself). */
export const getScrubStep = (repeats: number): number =>
  RAMP.find(({ from }) => repeats >= from)?.step ?? SCRUB_STEP_S

interface ScrubInput {
  /** Position chosen so far, or where the video is. */
  from: number
  duration: number
  direction: -1 | 1
  repeats: number
}

/** New target, kept inside the episode. */
export const moveScrub = ({
  from,
  duration,
  direction,
  repeats,
}: ScrubInput): number => {
  const target = from + direction * getScrubStep(repeats)
  // A second short of the end: landing on it would end the episode.
  return Math.min(Math.max(target, 0), Math.max(duration - 1, 0))
}
