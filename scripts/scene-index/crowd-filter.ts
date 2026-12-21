/**
 * Index-time filter of the crowd frames (S29), the T22 filter as far as a
 * hash-only batch allows: shared frames (another anime within combined
 * Hamming radius 4, `FILTER_DEFAULTS.radius`) and low-information frames.
 *
 * @module scripts/scene-index/crowd-filter
 * @remarks
 * The batch loader also drops flat frames by Color Layout flatness; a crowd
 * batch carries no pixels, so flat frames are recognised by their hashes
 * instead: a flat frame has (almost) no or all gradient bits in its dHash.
 * Stored rows that a new frame makes "shared" are not deleted here (the
 * loader does that); only the new frame is dropped.
 */
import { sharedFrameIndexes } from './crowd-sql'
import type { ClaimedFrame, Queryable } from './crowd-types'
import { FILTER_DEFAULTS } from './eval-filter'

const popcount = (v: bigint): number => v.toString(2).replaceAll('0', '').length

/** Flat frames hash to a dHash with (nearly) all bits equal. */
export const isLowInfoHash = (dhash: bigint): boolean => {
  const ones = popcount(dhash)
  return ones <= 2 || ones >= 62
}

export interface CrowdFilterResult {
  keep: ClaimedFrame[]
  flat: number
  shared: number
}

/** Frames of the batch worth storing. */
export const filterCrowdFrames = async (
  q: Queryable,
  animeId: number,
  frames: readonly ClaimedFrame[]
): Promise<CrowdFilterResult> => {
  const informative = frames.filter((f) => !isLowInfoHash(f.dhash))
  const shared =
    informative.length > 0
      ? await sharedFrameIndexes(
          q,
          animeId,
          informative,
          FILTER_DEFAULTS.radius
        )
      : new Set<number>()
  const keep = informative.filter((_, i) => !shared.has(i))
  return {
    keep,
    flat: frames.length - informative.length,
    shared: informative.length - keep.length,
  }
}
