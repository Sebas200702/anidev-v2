import type { HashMatchRow } from '../../src/domains/search/repositories/image-hash'
import { hammingDistance } from '../../src/lib/image-hash'
import type { QueryResult } from './types'

export type Rule = { phash: number; dhash: number }

/** The exact `pickPerceptual` rule of hash-step.ts for a threshold pair. */
export const decideOffline = (rows: HashMatchRow[], t: Rule): number | null => {
  const inRange = (r: HashMatchRow) =>
    r.phashDistance <= t.phash && r.dhashDistance <= t.dhash
  const best = [...rows].sort((a, b) => a.phashDistance - b.phashDistance)[0]
  if (!best || !inRange(best)) return null
  const ids = new Set(rows.filter(inRange).map((r) => r.animeId))
  return ids.size === 1 ? best.animeId : null
}

/** Offline hit / wrong / fall-through counts of positives and false positives. */
export const sweepRow = (results: QueryResult[], t: Rule) => {
  let hit = 0
  let wrong = 0
  let miss = 0
  let fp = 0
  let fpOwn = 0
  const pos = results.filter((r) => r.group === 'positive')
  const negs = results.filter((r) => r.group !== 'positive')
  for (const r of pos) {
    if (r.matchType === 'exact_match') {
      hit++
      continue
    }
    const a = decideOffline(r.rows, t)
    if (a === null) miss++
    else if (a === r.trueAnime) hit++
    else wrong++
  }
  for (const r of negs) {
    const a = decideOffline(r.rows, t)
    if (a === null) continue
    fp++
    if (a === r.trueAnime) fpOwn++
  }
  return {
    ...t,
    hit: hit / pos.length,
    wrong: wrong / pos.length,
    miss: miss / pos.length,
    fp,
    fpOwn,
    negs: negs.length,
  }
}

/** Pair distances between images of different anime (offline index stand-in). */
export const crossPairs = (
  items: { anime: number; phash: bigint; dhash: bigint }[],
  t: Rule[]
) => {
  const counts = t.map(() => 0)
  let pairs = 0
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i].anime === items[j].anime) continue
      pairs++
      const p = hammingDistance(items[i].phash, items[j].phash)
      const d = hammingDistance(items[i].dhash, items[j].dhash)
      t.forEach((r, k) => {
        if (p <= r.phash && d <= r.dhash) counts[k]++
      })
    }
  }
  return { pairs, counts }
}
