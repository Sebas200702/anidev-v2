/**
 * Right side of the music meta line: what the settings aside has chosen.
 *
 * @module domains/player/utils/music-summary/util
 */

export interface MusicSummaryInput {
  mode: 'audio' | 'video'
  resolution?: string
  versions: readonly number[]
  version?: number
  crossfadeSeconds: number
}

/**
 * `Video / 720p / v2 / Fade 4 s`; parts without a choice are left out.
 *
 * @example
 * buildMusicSummary({ mode: 'audio', versions: [1], crossfadeSeconds: 0 }) // 'Audio'
 */
export const buildMusicSummary = ({
  mode,
  resolution,
  versions,
  version,
  crossfadeSeconds,
}: MusicSummaryInput): string =>
  [
    mode === 'video' ? 'Video' : 'Audio',
    mode === 'video' ? resolution : undefined,
    versions.length > 1 && version !== undefined ? `v${version}` : undefined,
    crossfadeSeconds > 0 ? `Fade ${crossfadeSeconds} s` : undefined,
  ]
    .filter(Boolean)
    .join(' / ')
