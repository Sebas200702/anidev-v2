/**
 * Clock formatting for player times.
 *
 * @module domains/player/utils/format-time/util
 */

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * Formats seconds as `mm:ss` (`h:mm:ss` from one hour).
 *
 * @remarks Non-finite and negative values read as `00:00`.
 */
export const formatClock = (seconds: number): string => {
  const total =
    Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`
}

/** Placeholder shown while a total length is not known yet. */
export const UNKNOWN_DURATION_LABEL = '--:--'

/**
 * Formats a total length, or `--:--` while it is unknown (zero, negative or
 * non-finite): a length of `00:00` would read as a known, empty media.
 */
export const formatDuration = (seconds: number): string =>
  Number.isFinite(seconds) && seconds > 0
    ? formatClock(seconds)
    : UNKNOWN_DURATION_LABEL
