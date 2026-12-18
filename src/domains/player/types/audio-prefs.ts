/**
 * Global audio preferences: volumes, normalizer, equalizer and extras.
 *
 * @module domains/player/types/audio-prefs
 */

/** Kinds of audio the player mixes; each has its own volume. */
export type AudioKind = 'music' | 'anime' | 'trailer'

/** Centre frequencies of the 10-band equalizer, in Hz. */
export type BandKey =
  | 'f31'
  | 'f62'
  | 'f125'
  | 'f250'
  | 'f500'
  | 'f1k'
  | 'f2k'
  | 'f4k'
  | 'f8k'
  | 'f16k'

/** Gain of every band in dB. */
export type BandGains = Record<BandKey, number>

/** Preset profiles of the equalizer; `custom` uses the viewer's own bands. */
export type EqProfile =
  | 'flat'
  | 'bass'
  | 'treble'
  | 'vocals'
  | 'night'
  | 'cinema'
  | 'loudness'
  | 'custom'

/** Volume of each kind, 0-150 (percent). */
export interface AudioVolumes {
  general: number
  music: number
  anime: number
  trailer: number
}

export interface AudioPrefs {
  volume: AudioVolumes
  /** Even out the level of songs and episodes. */
  normalize: boolean
  profile: EqProfile
  /** Preamp before the bands, in dB. */
  preamp: number
  /** What the bands are now (the preset's, or the custom ones). */
  bands: BandGains
  /** The viewer's own bands, kept while a preset is chosen. */
  custom: BandGains
  /** Compress the dynamic range so quiet parts stay audible. */
  isNightMode: boolean
  /** Raise the range where voices are. */
  isDialogueBoost: boolean
  /** -100 (left) to 100 (right). */
  balance: number
  isMono: boolean
}
