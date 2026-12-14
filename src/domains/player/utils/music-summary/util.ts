/**
 * Both sides of the music meta line, as the music figures draw them.
 *
 * @module domains/player/utils/music-summary/util
 */

export interface MusicItemLineInput {
  /** Theme label such as `OP` or `ED 1`. */
  themeLabel?: string
  artist?: string
  title: string
}

/** Left side: `ED 1 · milet — Anytime Anywhere`. Unknown parts are left out. */
export const buildMusicItemLine = (input: MusicItemLineInput): string => {
  const song = input.artist ? `${input.artist} — ${input.title}` : input.title
  return input.themeLabel ? `${input.themeLabel} · ${song}` : song
}

export interface MusicSummaryInput {
  mode: 'audio' | 'video'
  resolution?: string
  version?: number
  /** Title of the next track. */
  next?: string
}

/**
 * Right side. Audio: `Next · bliss` (FIG 01). Video: `v1 · 720p · Next:
 * bliss` (FIG 03). Unknown parts are left out.
 */
export const buildMusicSummary = (input: MusicSummaryInput): string => {
  if (input.mode === 'audio') return input.next ? `Next · ${input.next}` : ''
  const version = input.version === undefined ? undefined : `v${input.version}`
  const next = input.next ? `Next: ${input.next}` : undefined
  return [version, input.resolution, next].filter(Boolean).join(' · ')
}
