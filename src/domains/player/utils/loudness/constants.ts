/**
 * Constants of loudness normalisation.
 *
 * @module domains/player/utils/loudness/constants
 */

/** Target RMS of a normalised track (about -18 dBFS). */
export const TARGET_RMS = 0.125

/** Gain limits: +6 dB at most, about -9 dB at least. */
export const MIN_GAIN = 0.35
export const MAX_GAIN = 2

/** Below this RMS the track is treated as silence and left alone. */
export const SILENCE_RMS = 0.0001

/** `localStorage` key prefix of the per-track gain. */
export const GAIN_KEY_PREFIX = 'anidev:player:loudness:'

/**
 * Samples measured before the gain is trusted: 40 blocks of 2048 taken every
 * 250 ms, about 10 s of music.
 */
export const MIN_MEASURED_SAMPLES = 2048 * 40

/** Blocks quieter than this are gaps, not music, and are not measured. */
export const GATE_RMS = 0.005

/** Milliseconds between two measured blocks. */
export const MEASURE_INTERVAL_MS = 250
