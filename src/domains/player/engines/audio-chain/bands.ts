/**
 * Bands, presets and the profile rules of the equalizer.
 *
 * @module domains/player/engines/audio-chain/bands
 */
import type { AudioPrefs, BandGains, BandKey, EqProfile } from '@player/types'

/** Bands from low to high, with their centre frequency in Hz. */
export const BAND_FREQUENCIES: Readonly<Record<BandKey, number>> = {
  f31: 31,
  f62: 62,
  f125: 125,
  f250: 250,
  f500: 500,
  f1k: 1000,
  f2k: 2000,
  f4k: 4000,
  f8k: 8000,
  f16k: 16000,
}

export const BAND_KEYS = Object.keys(BAND_FREQUENCIES) as BandKey[]

/** Largest boost or cut of a band or the preamp, in dB. */
export const EQ_RANGE_DB = 12

const bands = (...gains: number[]): BandGains =>
  Object.fromEntries(
    BAND_KEYS.map((key, index) => [key, gains[index] ?? 0])
  ) as BandGains

/** What each preset sets; `custom` has no preset of its own. */
export const PRESET_BANDS: Readonly<
  Record<Exclude<EqProfile, 'custom'>, BandGains>
> = {
  flat: bands(),
  bass: bands(7, 6, 5, 3, 1),
  treble: bands(0, 0, 0, 0, 0, 1, 3, 5, 6, 7),
  vocals: bands(-3, -2, -1, 1, 3, 4, 4, 3, 1, 0),
  night: bands(-2, -1, 0, 1, 2, 3, 3, 2, 1, 0),
  cinema: bands(5, 4, 2, 0, -1, 0, 2, 3, 4, 3),
  loudness: bands(6, 4, 1, 0, -1, -1, 0, 2, 4, 5),
}

/** The bands a profile stands for, given the viewer's custom ones. */
export const getProfileBands = (
  profile: EqProfile,
  custom: BandGains
): BandGains => (profile === 'custom' ? custom : PRESET_BANDS[profile])

/** Chooses a profile: the bands become its own. */
export const applyProfile = (
  audio: AudioPrefs,
  profile: EqProfile
): AudioPrefs => ({
  ...audio,
  profile,
  bands: { ...getProfileBands(profile, audio.custom) },
})

/** Moves one band: any edit makes the profile Custom and is kept as such. */
export const editBand = (
  audio: AudioPrefs,
  key: BandKey,
  gain: number
): AudioPrefs => {
  const edited = { ...audio.bands, [key]: gain }
  return { ...audio, profile: 'custom', bands: edited, custom: edited }
}
