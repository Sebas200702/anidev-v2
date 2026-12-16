/**
 * Hard negatives of the pilot: anime that are NOT indexed but share a
 * franchise with an indexed one, so the right wrong answer exists.
 *
 * @module scripts/scene-index/pick-hard
 */
import { SEED } from './config'
import { episodeNumbers, relatedCandidates } from './pick-db'
import { hasSource } from './resolve-source'
import { rng, tFraction } from './rng'
import type { NegativeEntry } from './types'

/** Seeded Fisher-Yates over a copy (input order is by mal_id, so stable). */
const shuffled = <T>(xs: T[]): T[] => {
  const next = rng(SEED, 'hard-negatives')
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Picks up to `count` hard negatives with a playable second episode;
 * `taken` (indexed + random negatives) is never reused. The manifest entry
 * records which indexed anime each one relates to.
 */
export const pickHardNegatives = async (
  indexed: number[],
  taken: Set<number>,
  count: number,
  frames: number,
  log: (msg: string) => void
): Promise<NegativeEntry[]> => {
  const out: NegativeEntry[] = []
  if (count <= 0) return out
  for (const c of shuffled(await relatedCandidates(indexed))) {
    if (out.length >= count) break
    if (taken.has(c.malId)) continue
    const eps = (await episodeNumbers(c.malId)).slice(0, 3)
    if (eps.length < 2 || !(await hasSource(c.malId, eps[1]))) continue
    taken.add(c.malId)
    const next = rng(SEED, `neg:${c.malId}`)
    out.push({
      malId: c.malId,
      title: c.title,
      episode: eps[1],
      tFracs: Array.from({ length: frames }, () => tFraction(next)),
      hard: true,
      relatedTo: c.relatedTo,
    })
    log(
      `hard negative ${out.length}/${count} ${c.malId} ${c.title} ~ ${c.relatedTo.map((r) => `${r.malId} ${r.relationType}`).join(', ')}`
    )
  }
  return out
}
