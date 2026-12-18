/**
 * Equalizer rows: choosing a profile or moving a band changes more than the
 * row's own value.
 *
 * @module domains/settings/components/setting-row/audio-rows
 */
import { applyProfile, editBand } from '@player/engines/audio-chain/bands'
import { sanitizeAudio } from '@player/services/persistence/audio-prefs'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import type { BandKey, EqProfile } from '@player/types'

const PROFILE = 'player.audio.profile'
const BAND = 'player.audio.bands.'

/**
 * Stores a profile or a band the way the equalizer needs.
 *
 * @returns `false` when the row is not one of those, so it stores as usual
 */
export const writeAudioRow = (path: string, value: unknown): boolean => {
  const isBand = path.startsWith(BAND)
  if (path !== PROFILE && !isBand) return false
  const audio = sanitizeAudio(
    readSetting('player.audio'),
    readSetting('music.normalize')
  )
  writeSetting(
    'player.audio',
    isBand
      ? editBand(audio, path.slice(BAND.length) as BandKey, Number(value))
      : applyProfile(audio, value as EqProfile)
  )
  return true
}
