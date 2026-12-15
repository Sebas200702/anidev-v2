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

/** `Subs · ES`, `Subs · off`, or plain `Subs` when YouTube offers none. */
export const getCaptionsLabel = (captions?: CaptionsState): string => {
  if (!captions || captions.tracks.length === 0) return 'Subs'
  return captions.active
    ? `Subs · ${captions.active.slice(0, 2).toUpperCase()}`
    : 'Subs · off'
}

/** Informational quality chip text. */
export const getQualityLabel = (height?: number): string => {
  if (!height) return 'YouTube · —'
  return `YouTube · ${height}p${height >= HD_HEIGHT ? ' HD' : ''}`
}

/**
 * Right side of the trailer meta line, as the trailer figure draws it:
 * `YouTube · 720p / Sub ES / 1×`; subtitles only when the video has some,
 * the quality once YouTube reports it.
 */
export const buildTrailerSummary = ({
  rate,
  captions,
  qualityHeight,
}: {
  rate: number
  captions?: CaptionsState
  qualityHeight?: number
}): string => {
  const hasTracks = (captions?.tracks.length ?? 0) > 0 || captions?.active
  const subtitles = captions?.active
    ? `Sub ${(captions.active.split('-')[0] ?? '').toUpperCase()}`
    : 'Sub off'
  return [
    qualityHeight ? `YouTube · ${qualityHeight}p` : 'YouTube',
    hasTracks ? subtitles : undefined,
    getSpeedLabel(rate),
  ]
    .filter(Boolean)
    .join(' / ')
}
