/**
 * Distances between Color Layout vectors.
 *
 * @module lib/scene-fingerprint/distance
 * @remarks `mpeg7Distance` is ported from `trace.moe-id` (soruly, MIT); see
 * `color-layout.ts` for the license note.
 */
import { NUM_C, NUM_Y, WEIGHTS } from './tables'

/** Plain Euclidean (L2) distance, what trace.moe's vector index computes. */
export const l2Distance = (
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number => {
  if (a.length !== b.length) throw new Error('Vector length mismatch')
  let s = 0
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2
  return Math.sqrt(s)
}

/** trace.moe similarity `(255 - d) / 255`, clamped to `[0, 1]`. */
export const traceMoeSimilarity = (distance: number): number =>
  Math.min(1, Math.max(0, (255 - distance) / 255))

/** Weighted MPEG-7 Color Layout distance (original `ColorLayout.distance`). */
export const mpeg7Distance = (
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number => {
  let y = 0
  let cb = 0
  let cr = 0
  for (let j = 0; j < NUM_Y; j++) y += WEIGHTS[0][j] * (a[j] - b[j]) ** 2
  for (let j = 0; j < NUM_C; j++) {
    cb += WEIGHTS[1][j] * (a[NUM_Y + j] - b[NUM_Y + j]) ** 2
    cr += WEIGHTS[2][j] * (a[NUM_Y + NUM_C + j] - b[NUM_Y + NUM_C + j]) ** 2
  }
  return Math.sqrt(y) + Math.sqrt(cb) + Math.sqrt(cr)
}
