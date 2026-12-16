/**
 * Distance of a query descriptor to every row of the index.
 *
 * @module scripts/scene-index/eval-distance
 */
import { mpeg7Distance } from '@lib/scene-fingerprint'
import type { SceneIndex } from './eval-index'

export type Descriptor =
  | 'cl-l2'
  | 'cl-mpeg7'
  | 'phash'
  | 'dhash'
  | 'phash+dhash'

/** Bytes a row stores for the descriptor, timestamp (4) excluded. */
export const DESCRIPTOR_BYTES: Record<Descriptor, number> = {
  'cl-l2': 33,
  'cl-mpeg7': 33,
  phash: 8,
  dhash: 8,
  'phash+dhash': 16,
}

/** One query as the evaluator searches it. */
export interface QueryDescriptor {
  cl: number[]
  phashHi: number
  phashLo: number
  dhashHi: number
  dhashLo: number
}

const popcount = (v: number): number => {
  let x = v - ((v >>> 1) & 0x55555555)
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333)
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

/** Hamming distance of two 64-bit hashes given as (hi, lo) u32 pairs. */
export const hamming64 = (
  ah: number,
  al: number,
  bh: number,
  bl: number
): number => popcount((ah ^ bh) >>> 0) + popcount((al ^ bl) >>> 0)

/** Distances (lower = closer) of `q` to each of the `ix.n` rows. */
export const distances = (
  ix: SceneIndex,
  desc: Descriptor,
  q: QueryDescriptor,
  out: Float64Array = new Float64Array(ix.n)
): Float64Array => {
  const { cl } = ix
  if (desc === 'cl-l2') {
    for (let r = 0; r < ix.n; r++) {
      let s = 0
      const o = r * 33
      for (let i = 0; i < 33; i++) {
        const d = cl[o + i] - q.cl[i]
        s += d * d
      }
      out[r] = Math.sqrt(s)
    }
  } else if (desc === 'cl-mpeg7') {
    for (let r = 0; r < ix.n; r++)
      out[r] = mpeg7Distance(cl.subarray(r * 33, r * 33 + 33), q.cl)
  } else {
    const p = desc !== 'dhash'
    const d = desc !== 'phash'
    for (let r = 0; r < ix.n; r++)
      out[r] =
        (p
          ? hamming64(ix.phashHi[r], ix.phashLo[r], q.phashHi, q.phashLo)
          : 0) +
        (d ? hamming64(ix.dhashHi[r], ix.dhashLo[r], q.dhashHi, q.dhashLo) : 0)
  }
  return out
}
