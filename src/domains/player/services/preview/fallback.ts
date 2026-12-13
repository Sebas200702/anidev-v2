/**
 * Fallback preview: a window of the track's own audio.
 *
 * @module domains/player/services/preview/fallback
 * @remarks
 * Used when the preview endpoint has no match for a track (or fails): the
 * preview plays 30 s of `/media/music/{id}/audio` starting around 30% in,
 * which is usually past the intro.
 */
import { PREVIEW_MAX_SECONDS } from './constants'

/** Tracks shorter than this play their preview from the start. */
const SHORT_TRACK_SECONDS = 40

/** URL of the track's own audio. */
export const getFallbackUrl = (musicId: number): string =>
  `/media/music/${musicId}/audio`

/** Second where the fallback window starts, for a track of `duration`. */
export const getFallbackStart = (duration: number): number => {
  if (!Number.isFinite(duration) || duration < SHORT_TRACK_SECONDS) return 0
  return Math.min(duration * 0.3, duration - PREVIEW_MAX_SECONDS)
}
