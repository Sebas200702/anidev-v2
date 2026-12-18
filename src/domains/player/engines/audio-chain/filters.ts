/**
 * What each biquad of the chain is: type, frequency and Q.
 *
 * @module domains/player/engines/audio-chain/filters
 */
import type { AudioPrefs, BandKey } from '@player/types'
import { BAND_FREQUENCIES, BAND_KEYS } from './bands'

export interface FilterSpec {
  type: 'lowshelf' | 'peaking' | 'highshelf'
  frequency: number
  q: number
  gain: number
}

/** Q of the peaking bands: about one octave wide. */
export const BAND_Q = 1.41

/** Dialogue boost: centre, Q and gain (dB) over the range of voices. */
export const DIALOGUE = { frequency: 3000, q: 0.9, gain: 4 }

/** The type of a band: shelves at both ends, peaks between. */
export const getBandType = (key: BandKey): FilterSpec['type'] => {
  if (key === BAND_KEYS[0]) return 'lowshelf'
  if (key === BAND_KEYS.at(-1)) return 'highshelf'
  return 'peaking'
}

/** The ten bands followed by the dialogue filter, as the chain sets them. */
export const getFilterSpecs = (audio: AudioPrefs): FilterSpec[] => [
  ...BAND_KEYS.map((key) => ({
    type: getBandType(key),
    frequency: BAND_FREQUENCIES[key],
    q: BAND_Q,
    gain: audio.bands[key],
  })),
  {
    type: 'peaking',
    frequency: DIALOGUE.frequency,
    q: DIALOGUE.q,
    gain: audio.isDialogueBoost ? DIALOGUE.gain : 0,
  },
]
