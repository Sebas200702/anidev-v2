/**
 * Constants of loudness normalisation.
 *
 * @module domains/player/utils/loudness/constants
 * @remarks
 * Calibrated on the catalogue (December 2026): songs are published at
 * -16 LUFS; episodes and films range from -18 to -34 LUFS, most near -21.
 */
import type { LoudnessProfile, NormalizedKind } from './types'

/** Level everything is brought to, in LUFS. */
export const TARGET_LUFS = -18

/** Gain limits in dB: the boost covers the quietest film measured. */
export const MIN_GAIN_DB = -12
export const MAX_GAIN_DB = 16

/** Length of a measured block (ITU-R BS.1770), and how often one is taken. */
export const BLOCK_SECONDS = 0.4
export const MEASURE_INTERVAL_MS = 400

/** Samples that only settle the filters before a block is measured. */
export const WARMUP_SAMPLES = 4096

/** Blocks under this level are silence and never count (BS.1770). */
export const ABSOLUTE_GATE_LUFS = -70

/** Blocks this far under the average do not count either (BS.1770). */
export const RELATIVE_GATE_LU = -10

/** Largest gain change per block while something plays, in dB. */
export const MAX_STEP_DB = 0.5

/** Blocks between two saves of the level: about 10 s. */
export const SAVE_EVERY_BLOCKS = 25

/** `localStorage` key of the measured levels, and how many are kept. */
export const LEVELS_KEY = 'anidev:player:lufs'
export const MAX_STORED_LEVELS = 300

/**
 * What is assumed before measuring, per kind. The expected level counts as
 * `priorBlocks` measured ones, so a quiet intro does not raise the volume.
 * Songs are nearly all published at the same level, so theirs weighs more; a
 * song is settled after 4 min of measures (over any number of plays). Anime
 * vary: a minute is enough to leave the expected level, and the episodes of
 * one anime share a level that every episode refines.
 */
export const LOUDNESS_PROFILES: Record<NormalizedKind, LoudnessProfile> = {
  music: { lufs: -16, priorBlocks: 600, storedBlocks: 600, settledAt: 600 },
  anime: { lufs: -21, priorBlocks: 75, storedBlocks: 300 },
}
