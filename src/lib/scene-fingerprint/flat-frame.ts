/**
 * Flat (near-uniform) frame detection from the Color Layout descriptor, for
 * the index-time pass that drops black / white / fade frames.
 *
 * @module lib/scene-fingerprint/flat-frame
 *
 * @remarks
 * A solid frame has no AC energy: every AC coefficient quantizes to the
 * neutral value 16 (`quantAc(0) >> 3`). The sum of the deviations of the 30
 * AC coefficients is therefore a cheap, hash-independent flatness measure.
 */

/** Color Layout length: 21 Y + 6 Cb + 6 Cr. */
const LENGTH = 33
/** Quantized value of a zero AC coefficient. */
const NEUTRAL = 16
/** DC coefficient positions (Y, Cb, Cr). */
const DC = new Set([0, 21, 27])

/**
 * Sum of `|ac - 16|` over the 30 AC coefficients (0 = perfectly flat).
 *
 * @throws {Error} When the descriptor is not 33 values
 */
export const colorLayoutFlatness = (cl: ArrayLike<number>): number => {
  if (cl.length !== LENGTH) throw new Error(`Expected ${LENGTH} coefficients`)
  let sum = 0
  for (let i = 0; i < LENGTH; i++)
    if (!DC.has(i)) sum += Math.abs(cl[i] - NEUTRAL)
  return sum
}

/** True when the frame's flatness is at or under `maxFlatness`. */
export const isFlatFrame = (
  cl: ArrayLike<number>,
  maxFlatness: number
): boolean => colorLayoutFlatness(cl) <= maxFlatness
