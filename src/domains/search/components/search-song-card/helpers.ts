/**
 * Waveform helpers of the music list row.
 *
 * @module domains/search/components/search-song-card/helpers
 */
import {
  WAVEFORM_BAR_PITCH,
  WAVEFORM_BAR_WIDTH,
  WAVEFORM_HEIGHT_PX,
  WAVEFORM_LANE_HEIGHT,
  WAVEFORM_LEVELS,
} from './constants'

const hashSeed = (seed: string): number => {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Decorative waveform: one height step per bar, stable for a given song so
 * the shape never changes between renders.
 *
 * @remarks Park–Miller steps from an FNV-1a hash of the seed, eased by a
 * slow sine so neighbouring bars look like one sound.
 */
export const getWaveformLevels = (seed: string, count: number): number[] => {
  let state = (hashSeed(seed) % 2147483646) + 1
  return Array.from({ length: count }, (_, index) => {
    state = (state * 16807) % 2147483647
    const noise = state / 2147483647
    const swell = (Math.sin(index / 4 + (state % 7)) + 1) / 2
    const level = Math.floor((noise * 0.55 + swell * 0.45) * WAVEFORM_LEVELS)
    return Math.min(WAVEFORM_LEVELS - 1, level)
  })
}

/**
 * The waveform as one SVG path: a rectangle per bar, vertically centred in
 * the lane, taller bars for higher levels.
 */
export const getWaveformPath = (
  seed: string,
  count: number
): { path: string; width: number; height: number } => {
  const path = getWaveformLevels(seed, count)
    .map((level, index) => {
      const bar = WAVEFORM_HEIGHT_PX[level] ?? WAVEFORM_HEIGHT_PX[0]
      const y = (WAVEFORM_LANE_HEIGHT - bar) / 2
      return `M${index * WAVEFORM_BAR_PITCH} ${y}h${WAVEFORM_BAR_WIDTH}v${bar}h-${WAVEFORM_BAR_WIDTH}z`
    })
    .join('')
  return {
    path,
    width:
      count * WAVEFORM_BAR_PITCH - (WAVEFORM_BAR_PITCH - WAVEFORM_BAR_WIDTH),
    height: WAVEFORM_LANE_HEIGHT,
  }
}
