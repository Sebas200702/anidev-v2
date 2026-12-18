/**
 * When the "Next season" notice shows before the last episode ends.
 *
 * @module domains/player/utils/queue-end-window/util
 * @remarks
 * From the start of the ending that runs to the end of the episode when the
 * chapters know it, else `waitSeconds` before the end ("Wait before an
 * episode"). The notice counts down to the end, which is when the sequel
 * starts. With no wait there is no notice: the sequel just starts.
 */

/** Seconds before the window at which the sequel is looked up. */
export const SEQUEL_LOOKAHEAD_S = 15

/** An ending within this many seconds of the end counts as "to the end". */
const END_TOLERANCE_S = 2

/** The chapter shape the window needs. */
export interface WindowChapter {
  title: string
  start: number
  end: number
}

/** Second at which the notice appears, or `undefined` for no notice. */
export const queueEndWindowStart = (
  duration: number,
  waitSeconds: number,
  chapters: readonly WindowChapter[]
): number | undefined => {
  if (duration <= 0 || waitSeconds <= 0) return undefined
  const ending = chapters.find(
    ({ title, start, end }) =>
      title.toLowerCase() === 'ending' &&
      start > 0 &&
      start < duration &&
      end >= duration - END_TOLERANCE_S
  )
  return Math.max(ending ? ending.start : duration - waitSeconds, 0)
}

/** Whole seconds left in the episode and the share of the window left. */
export const queueEndCountdown = (
  position: number,
  duration: number,
  start: number
): { seconds: number; remaining: number } => {
  const left = Math.max(duration - position, 0)
  return {
    seconds: Math.ceil(left),
    remaining: Math.min(left / Math.max(duration - start, 1), 1),
  }
}
