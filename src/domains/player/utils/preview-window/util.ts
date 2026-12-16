/**
 * Where a track's preview starts.
 *
 * @module domains/player/utils/preview-window/util
 */
import { PREVIEW_SHORT_TRACK_SECONDS, PREVIEW_START_RATIO } from './constants'

/**
 * Second the preview of a track starts at.
 *
 * @param durationSeconds - Track length; unknown (`null`, `NaN`, infinite or
 *   not positive) plays from the start
 * @returns `floor(30%)` of a track longer than 40 s, otherwise `0`
 */
export const computePreviewStart = (
  durationSeconds: number | null | undefined
): number => {
  if (durationSeconds == null || !Number.isFinite(durationSeconds)) return 0
  if (durationSeconds <= PREVIEW_SHORT_TRACK_SECONDS) return 0
  return Math.floor(durationSeconds * PREVIEW_START_RATIO)
}
