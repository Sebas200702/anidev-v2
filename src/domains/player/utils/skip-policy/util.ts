/**
 * Rules for skipping openings and endings (the «Omitir opening / ending»
 * preference).
 *
 * @module domains/player/utils/skip-policy/util
 */
import type { PlayerPrefs, SkipSegmentsPref } from '@player/types'

/**
 * Whether the player should skip the segment on its own.
 *
 * @param mode - `prefs.video.skipSegments`
 * @param segmentKey - Identity of the segment under the playhead, if any
 * @param skippedKey - Identity of the last segment skipped automatically
 *
 * @remarks
 * A segment is skipped once: if the viewer seeks back into it, it plays.
 */
export const decideAutoSkip = (
  mode: SkipSegmentsPref,
  segmentKey: string | undefined,
  skippedKey: string | undefined
): boolean =>
  mode === 'auto' && segmentKey !== undefined && segmentKey !== skippedKey

/** The skip button is offered unless the viewer chose «Nunca». */
export const isSkipButtonShown = (mode: SkipSegmentsPref): boolean =>
  mode !== 'never'

/** Preference that rules a segment, by its title (`Ending`, `Recap`…). */
export const getSkipMode = (
  video: PlayerPrefs['video'],
  title = ''
): SkipSegmentsPref => {
  if (/ending/i.test(title)) return video.skipEndings
  return /recap/i.test(title) ? video.skipRecaps : video.skipSegments
}
