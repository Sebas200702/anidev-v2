/**
 * Whether a saved position counts as a finished episode.
 *
 * @module domains/search/components/continue-shelf/finished
 */
import { FINISHED_SHARE } from './constants'

/** `true` from {@link FINISHED_SHARE} of a known duration (100 % included). */
export const isFinishedPosition = (
  seconds: number,
  duration: number
): boolean => duration > 0 && seconds / duration >= FINISHED_SHARE
