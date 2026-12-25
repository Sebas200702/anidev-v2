/**
 * Equalizer rows: choosing a profile or moving a band changes more than the
 * row's own value.
 *
 * @module domains/settings/components/setting-row/audio-rows
 */
import { applyProfile, editBand } from '@player/engines/audio-chain/bands'
import { sanitizeAudio } from '@player/services/persistence'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import type { BandKey, EqProfile } from '@player/types'

const PROFILE = 'player.audio.profile'
const BAND = 'player.audio.bands.'

const isAudioRow = (path: string) => path === PROFILE || path.startsWith(BAND)

/** Where the choice of a row really lives: the equalizer rows share one. */
export const getStoredPath = (path: string): string =>
  isAudioRow(path) ? 'player.audio' : path

/**
 * Stores a profile or a band the way the equalizer needs.
 *
 * @returns `false` when the row is not one of those, so it stores as usual
 */
export const writeAudioRow = (path: string, value: unknown): boolean => {
  if (!isAudioRow(path)) return false
  const isBand = path.startsWith(BAND)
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
