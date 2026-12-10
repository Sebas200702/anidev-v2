/**
 * Pure helpers the theme player uses to report preview progress.
 *
 * @module domains/anime/components/anime-themes/progress
 */
import { SECONDS_PER_MINUTE } from './player-constants'

/**
 * Formats a playback position as `m:ss`.
 *
 * @example formatPlaybackTime(75) // '1:15'
 */
export const formatPlaybackTime = (seconds: number): string => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const minutes = Math.floor(whole / SECONDS_PER_MINUTE)
  const rest = String(whole % SECONDS_PER_MINUTE).padStart(2, '0')
  return `${minutes}:${rest}`
}

/**
 * Position as a CSS percentage of the duration; `0%` until the duration is
 * known (streams report `NaN` or `Infinity` first).
 */
export const getProgressPercent = (
  currentTime: number,
  duration: number
): string => {
  if (!Number.isFinite(duration) || duration <= 0) return '0%'
  const ratio = Math.min(1, Math.max(0, currentTime / duration))
  return `${Math.round(ratio * 1000) / 10}%`
}
