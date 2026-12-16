/**
 * Index-time pass that drops non-discriminative frames (S20a): flat frames
 * (black / white / fades, by Color Layout AC energy) and frames whose
 * pHash+dHash recur in other anime (shared OP/ED, recaps, logos).
 *
 * @module scripts/scene-index/eval-filter
 */
import { flagSharedFrames, isFlatFrame } from '@lib/scene-fingerprint'
import { pick, type SceneIndex } from './eval-index'

/** Which filter stages a config applies. */
export type FilterMode = 'off' | 'index' | 'full'

/** Defaults calibrated on the 100-anime pilot (see the report). */
export const FILTER_DEFAULTS = {
  /** Frames with Color Layout AC flatness at or under this are dropped. */
  maxFlatness: 2,
  /** Combined pHash+dHash Hamming radius for "the same frame in another anime". */
  radius: 4,
  /** Distinct anime within the radius that make a frame shared. */
  minGroups: 2,
}

export type FilterOptions = typeof FILTER_DEFAULTS

export interface FilterStats {
  rows: number
  flat: number
  shared: number
  /** Flat and shared at once. */
  both: number
  kept: number
}

/** Per-row verdicts of the filter stages (1 = flagged) and their counts. */
export const flagRows = (
  ix: SceneIndex,
  o: FilterOptions = FILTER_DEFAULTS
): { flat: Uint8Array; shared: Uint8Array; stats: FilterStats } => {
  const shared = flagSharedFrames(
    { ...ix, group: Uint32Array.from(ix.file, (f) => ix.files[f].malId) },
    { radius: o.radius, minGroups: o.minGroups }
  )
  const flat = new Uint8Array(ix.n)
  const stats: FilterStats = {
    rows: ix.n,
    flat: 0,
    shared: 0,
    both: 0,
    kept: 0,
  }
  for (let r = 0; r < ix.n; r++) {
    flat[r] = isFlatFrame(ix.cl.subarray(r * 33, r * 33 + 33), o.maxFlatness)
      ? 1
      : 0
    stats.flat += flat[r]
    stats.shared += shared[r]
    stats.both += flat[r] & shared[r]
    stats.kept += flat[r] | shared[r] ? 0 : 1
  }
  return { flat, shared, stats }
}

/** The index without the non-discriminative rows. */
export const applyFrameFilter = (
  ix: SceneIndex,
  o: FilterOptions = FILTER_DEFAULTS
): { ix: SceneIndex; stats: FilterStats } => {
  const { flat, shared, stats } = flagRows(ix, o)
  const keep: number[] = []
  for (let r = 0; r < ix.n; r++) if (!flat[r] && !shared[r]) keep.push(r)
  return { ix: pick(ix, keep), stats }
}
