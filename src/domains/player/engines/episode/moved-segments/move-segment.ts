/**
 * One segment brought onto the file on screen.
 *
 * @module domains/player/engines/episode/moved-segments/move-segment
 */
import type { SkipSegment } from '@anime/services/skip-times'
import { shiftAt, type Alignment } from '@player/engines/episode/cue-align'

/** A moved segment whose length changed more than this spans two cuts. */
const MAX_LENGTH_CHANGE = 3
/** A moved segment may stick out of the video by this much. */
const EDGE_TOLERANCE = 2

/** Each end moved by the shift of its own time; `undefined` if unsound. */
export const moveSegment = (
  alignment: Alignment,
  { kind, startSeconds, endSeconds }: SkipSegment,
  duration: number
): SkipSegment | undefined => {
  const startShift = shiftAt(alignment, startSeconds)
  const endShift = shiftAt(alignment, endSeconds)
  if (startShift === null || endShift === null) return undefined
  const start = startSeconds + startShift
  const end = endSeconds + endShift
  const isUnsound =
    Math.abs(endShift - startShift) > MAX_LENGTH_CHANGE ||
    start < -EDGE_TOLERANCE ||
    end > duration + EDGE_TOLERANCE
  if (isUnsound) return undefined
  return {
    kind,
    startSeconds: Math.max(0, start),
    endSeconds: Math.min(end, duration),
  }
}
