/**
 * Gain maths of the volumes.
 *
 * @module domains/player/engines/audio-chain/gain
 */
import type { AudioKind, AudioPrefs } from '@player/types'

/** Largest volume a kind or the general one can reach, in percent. */
export const MAX_VOLUME_PERCENT = 150

/** Percent to a linear gain, kept between 0 and 1.5. */
export const percentToGain = (percent: number): number =>
  Math.min(Math.max(percent, 0), MAX_VOLUME_PERCENT) / 100

/** dB to a linear gain. */
export const dbToGain = (db: number): number => 10 ** (db / 20)

/** Gain of one kind: general × its own. */
export const getKindGain = (audio: AudioPrefs, kind: AudioKind): number =>
  percentToGain(audio.volume.general) * percentToGain(audio.volume[kind])

/**
 * What a cross-origin trailer can do: its embed only takes 0-100 %, so
 * boosts are cut off.
 */
export const getEmbedScale = (audio: AudioPrefs): number =>
  Math.min(getKindGain(audio, 'trailer'), 1)
