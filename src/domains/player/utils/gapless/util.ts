/**
 * Pure scheduling rules of the gapless hand-over (crossfade 0).
 *
 * @module domains/player/utils/gapless/util
 * @remarks
 * The next track is prepared on a second engine ahead of time, paused at zero
 * gain, and started a few milliseconds before the current one ends so the
 * output has no silence between the two.
 */
import { GAPLESS_LEAD_MS, GAPLESS_PREPARE_SECONDS } from './constants'

/** Whether the next track should be loaded now. */
export const shouldPrepareGapless = (
  position: number,
  duration: number
): boolean =>
  Number.isFinite(duration) &&
  duration > 0 &&
  duration - position <= GAPLESS_PREPARE_SECONDS

/**
 * Milliseconds to wait before starting the second engine.
 *
 * @returns `undefined` when the duration or the rate is unknown
 */
export const getGaplessDelayMs = (
  position: number,
  duration: number,
  rate: number
): number | undefined => {
  if (!Number.isFinite(duration) || duration <= 0 || rate <= 0) return undefined
  return Math.max(0, ((duration - position) / rate) * 1000 - GAPLESS_LEAD_MS)
}
