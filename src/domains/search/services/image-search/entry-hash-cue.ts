/**
 * Nearest-hash cue of the entry score (S24): how close the query hashes are
 * to the catalog images of each franchise entry. It is a bounded bonus, never
 * a threshold: a close entry gains points, a far one gains none.
 *
 * @module domains/search/services/image-search/entry-hash-cue
 */

import type { NearestPerAnimeRow } from '@search/repositories/image-hash'

/** Most points the cue adds (the weight of a year match, below the margin). */
export const HASH_CUE_MAX_BONUS = 3

/**
 * Mean pHash/dHash distance (bits) at and beyond which the cue adds nothing.
 * Re-crops of the same artwork land well under it (the hash layer accepts
 * 8 / 10 bits); unrelated images sit around 28-32.
 */
export const HASH_CUE_MAX_DISTANCE = 14

/** Bonus of a mean distance in bits: linear from the maximum to zero. */
export function hashCueBonus(meanDistance: number): number {
  if (!(meanDistance < HASH_CUE_MAX_DISTANCE)) return 0
  return (
    Math.round(
      HASH_CUE_MAX_BONUS * (1 - meanDistance / HASH_CUE_MAX_DISTANCE) * 100
    ) / 100
  )
}

/**
 * Bonus per anime id from its nearest image. Entries whose nearest image is
 * the same `src` (one artwork shared by several entries) get no bonus: the
 * image cannot tell them apart.
 */
export function hashCueBonuses(
  nearest: NearestPerAnimeRow[]
): Map<number, number> {
  const owners = new Map<string, number>()
  for (const row of nearest) owners.set(row.src, (owners.get(row.src) ?? 0) + 1)
  return new Map(
    nearest.map((row) => [
      row.animeId,
      (owners.get(row.src) ?? 0) > 1
        ? 0
        : hashCueBonus((row.phashDistance + row.dhashDistance) / 2),
    ])
  )
}

/** Hash-bonus lead over every rival that singles an entry out (S25). */
export const PROBABLE_MIN_HASH_LEAD = 1

/**
 * The entry the nearest-hash cue separates from all the others (its bonus
 * leads every rival's by {@link PROBABLE_MIN_HASH_LEAD}), else `null`. With no
 * such lead the image cannot tell the entries apart (S25).
 */
export function hashSeparated(
  ranked: { row: { malId: number }; hashBonus?: number }[]
): number | null {
  const bonus = (e: (typeof ranked)[number]) => e.hashBonus ?? 0
  const best = ranked.reduce<(typeof ranked)[number] | undefined>(
    (top, e) => (top === undefined || bonus(e) > bonus(top) ? e : top),
    undefined
  )
  if (!best || ranked.length < 2) return null
  const rival = Math.max(
    ...ranked.filter((e) => e !== best).map((e) => bonus(e))
  )
  return bonus(best) - rival >= PROBABLE_MIN_HASH_LEAD ? best.row.malId : null
}
