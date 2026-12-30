/**
 * Right side of the music meta line, as the music figures draw it.
 *
 * @module domains/player/utils/music-summary/util
 */

import { clientText } from '@shared/i18n/translate/client'

export interface MusicSummaryInput {
  mode: 'audio' | 'video'
  /** Theme label such as `OP` or `ED 1`. */
  themeLabel?: string
  animeTitle?: string
  resolution?: string
  versions: readonly number[]
  version?: number
  /** The next track, `Title — Artist`. */
  next?: string
}

/**
 * Audio: `OP · [Oshi no Ko] / Next · Title — Artist`. Video:
 * `Video · 1080p / v2 / Next · Title`. Unknown parts are left out.
 */
export const buildMusicSummary = (input: MusicSummaryInput): string => {
  const theme = [input.themeLabel, input.animeTitle].filter(Boolean).join(' · ')
  const lead =
    input.mode === 'video'
      ? [clientText('Video'), input.resolution].filter(Boolean).join(' · ')
      : theme
  const version =
    input.mode === 'video' &&
    input.versions.length > 1 &&
    input.version !== undefined
      ? `v${input.version}`
      : undefined
  return [lead, version, input.next ? `Next · ${input.next}` : undefined]
    .filter(Boolean)
    .join(' / ')
}
