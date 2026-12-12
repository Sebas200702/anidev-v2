/**
 * Label helpers of the trailer bar's tickets.
 *
 * @module domains/player/components/TrailerDockBar/helpers
 */
import type { CaptionsState } from '@player/types'

/** Heights from which YouTube calls a quality "HD". */
const HD_HEIGHT = 1080

/** `1.5` → `1.5×`. */
export const getSpeedLabel = (rate: number): string => `${rate}×`

/** `Subs · ES`, `Subs · off`, or `Subs · n/d` when YouTube offers none. */
export const getCaptionsLabel = (captions?: CaptionsState): string => {
  if (!captions || captions.tracks.length === 0) return 'Subs · n/d'
  return captions.active
    ? `Subs · ${captions.active.slice(0, 2).toUpperCase()}`
    : 'Subs · off'
}

/** Informational quality chip text. */
export const getQualityLabel = (height?: number): string => {
  if (!height) return 'YouTube · —'
  return `YouTube · ${height}p${height >= HD_HEIGHT ? ' HD' : ''}`
}
