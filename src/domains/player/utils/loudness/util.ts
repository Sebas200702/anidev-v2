/**
 * RMS measurement, normalisation gain and its local storage.
 *
 * @module domains/player/utils/loudness/util
 * @remarks
 * The engine feeds time-domain blocks from an `AnalyserNode` while a track
 * plays for the first time, then stores the gain per track so later plays
 * start at the right level with no measuring.
 */
import {
  GAIN_KEY_PREFIX,
  MAX_GAIN,
  MIN_GAIN,
  SILENCE_RMS,
  TARGET_RMS,
} from './constants'
import type { GainStorage, RmsMeter } from './types'

/** Accumulates the RMS over any number of sample blocks. */
export const createRmsMeter = (): RmsMeter => {
  let sumSquares = 0
  let count = 0
  return {
    add(samples) {
      for (const sample of samples) sumSquares += sample * sample
      count += samples.length
    },
    getRms: () => (count === 0 ? 0 : Math.sqrt(sumSquares / count)),
    getSampleCount: () => count,
  }
}

/** Linear gain that brings `rms` to the target level, within safe limits. */
export const getNormalizationGain = (rms: number): number => {
  if (rms < SILENCE_RMS) return 1
  return Math.min(MAX_GAIN, Math.max(MIN_GAIN, TARGET_RMS / rms))
}

/** Stored gain of a track, `undefined` when never measured or unreadable. */
export const readStoredGain = (
  storage: Pick<GainStorage, 'getItem'> | undefined,
  musicId: number
): number | undefined => {
  try {
    const value = Number(storage?.getItem(`${GAIN_KEY_PREFIX}${musicId}`))
    return Number.isFinite(value) && value > 0 ? value : undefined
  } catch {
    return undefined
  }
}

/** Remembers the gain of a track; storage failures are ignored. */
export const writeStoredGain = (
  storage: Pick<GainStorage, 'setItem'> | undefined,
  musicId: number,
  gain: number
): void => {
  try {
    storage?.setItem(`${GAIN_KEY_PREFIX}${musicId}`, String(gain))
  } catch {
    // Private mode or full storage: the track is measured again next time.
  }
}
