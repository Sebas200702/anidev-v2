/**
 * Random negatives of the top-N index: popular anime that are NOT indexed
 * (ranks after N, plus the dropped long series).
 *
 * @module scripts/scene-index/pick-top-neg
 */
import { SEED } from './config'
import { episodeNumbers } from './pick-db'
import { type TopCandidate, afterTop } from './pick-top-db'
import { hasSource } from './resolve-source'
import { rng, tFraction } from './rng'
import type { NegativeEntry } from './types'

/** Candidates after the top N considered for random negatives. */
const POOL_AFTER_TOP = 300

/** Picks up to `count` seeded random negatives with a playable 2nd episode. */
export const pickRandomNegatives = async (
  top: number,
  dropped: TopCandidate[],
  taken: Set<number>,
  count: number,
  frames: number,
  log: (msg: string) => void
): Promise<NegativeEntry[]> => {
  const out: NegativeEntry[] = []
  if (count <= 0) return out
  const next = rng(SEED, 'top-random-negatives')
  const pool = [...dropped, ...(await afterTop(top, POOL_AFTER_TOP))].filter(
    (c) => !taken.has(c.malId)
  )
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  for (const c of pool) {
    if (out.length >= count) break
    const eps = await episodeNumbers(c.malId)
    if (eps.length < 2 || !(await hasSource(c.malId, eps[1]))) continue
    taken.add(c.malId)
    const f = rng(SEED, `neg:${c.malId}`)
    out.push({
      malId: c.malId,
      title: c.title,
      episode: eps[1],
      tFracs: Array.from({ length: frames }, () => tFraction(f)),
    })
    log(`negative ${out.length}/${count} ${c.malId} ${c.title}`)
  }
  return out
}
