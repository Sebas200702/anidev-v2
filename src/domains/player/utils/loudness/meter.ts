/**
 * Integrated loudness and the gain that corrects it.
 *
 * @module domains/player/utils/loudness/meter
 * @remarks
 * Blocks are counted in a histogram of 0.1 LU steps, so a two-hour film costs
 * the same memory as a song. The starting level is weighed in dB, by blocks:
 * averaging powers instead would let it hide a much quieter film for long.
 */
import {
  ABSOLUTE_GATE_LUFS,
  MAX_GAIN_DB,
  MIN_GAIN_DB,
  RELATIVE_GATE_LU,
  TARGET_LUFS,
} from './constants'
import type { Level, LoudnessMeter } from './types'

const STEPS_PER_LU = 10
const HISTOGRAM_SIZE = 800

/** K-weighted power to LUFS. */
export const powerToLufs = (power: number): number =>
  power > 0 ? -0.691 + 10 * Math.log10(power) : Number.NEGATIVE_INFINITY

const lufsToPower = (lufs: number): number => 10 ** ((lufs + 0.691) / 10)

const POWERS = Float64Array.from({ length: HISTOGRAM_SIZE }, (_, step) =>
  lufsToPower(ABSOLUTE_GATE_LUFS + (step + 0.5) / STEPS_PER_LU)
)

/** Creates a meter that starts at `start`, worth `start.blocks` blocks. */
export const createLoudnessMeter = (start: Level): LoudnessMeter => {
  const histogram = new Uint32Array(HISTOGRAM_SIZE)
  let blocks = 0

  /** Average power of the blocks louder than `gate`. */
  const getMean = (gate: number): number => {
    let [sum, count] = [0, 0]
    for (let step = 0; step < HISTOGRAM_SIZE; step += 1) {
      const amount = histogram[step] ?? 0
      const power = POWERS[step] ?? 0
      if (amount === 0 || power <= gate) continue
      sum += power * amount
      count += amount
    }
    return count === 0 ? 0 : sum / count
  }

  return {
    add(power) {
      const lufs = powerToLufs(power)
      if (!(lufs > ABSOLUTE_GATE_LUFS)) return
      const step = Math.floor((lufs - ABSOLUTE_GATE_LUFS) * STEPS_PER_LU)
      const index = Math.min(step, HISTOGRAM_SIZE - 1)
      histogram[index] = (histogram[index] ?? 0) + 1
      blocks += 1
    },
    getLufs() {
      if (blocks === 0) return start.lufs
      const gate = getMean(0) * 10 ** (RELATIVE_GATE_LU / 10)
      const measured = powerToLufs(getMean(gate))
      const weight = start.blocks + blocks
      return (start.lufs * start.blocks + measured * blocks) / weight
    },
    getBlocks: () => blocks,
  }
}

/** Gain in dB that brings `lufs` to the target, within safe limits. */
export const getNormalizationDb = (lufs: number): number =>
  Number.isFinite(lufs)
    ? Math.min(MAX_GAIN_DB, Math.max(MIN_GAIN_DB, TARGET_LUFS - lufs))
    : 0
