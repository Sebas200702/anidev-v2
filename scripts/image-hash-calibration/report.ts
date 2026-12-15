import { median } from './stats'
import type { QueryResult } from './types'

const pctOf = (n: number, d: number) => +((100 * n) / d).toFixed(1)

/** Hit / wrong / fall-through % and median raw distances per variant. */
export const perVariant = (results: QueryResult[]) => {
  const names = [
    ...new Set(
      results.filter((r) => r.group === 'positive').map((r) => r.variant)
    ),
  ]
  return names.map((variant) => {
    const rs = results.filter(
      (r) => r.group === 'positive' && r.variant === variant
    )
    const hit = rs.filter((r) => r.hitAnime === r.trueAnime).length
    const wrong = rs.filter(
      (r) => r.hitAnime !== null && r.hitAnime !== r.trueAnime
    ).length
    return {
      variant,
      n: rs.length,
      hit: pctOf(hit, rs.length),
      wrong: pctOf(wrong, rs.length),
      fallThrough: pctOf(rs.length - hit - wrong, rs.length),
      exact: pctOf(
        rs.filter((r) => r.matchType === 'exact_match').length,
        rs.length
      ),
      medPhash: median(rs.map((r) => r.truePhash ?? 64)),
      medDhash: median(rs.map((r) => r.trueDhash ?? 64)),
    }
  })
}

/** Negatives: hits through the real step plus nearest-row distance stats. */
export const negatives = (results: QueryResult[]) => {
  const groups = [
    ...new Set(
      results.filter((r) => r.group !== 'positive').map((r) => r.group)
    ),
  ]
  return groups.map((group) => {
    const rs = results.filter((r) => r.group === group)
    const hits = rs.filter((r) => r.hitAnime !== null)
    const nearest = rs.map((r) => r.rows[0]?.phashDistance ?? 15)
    return {
      group,
      n: rs.length,
      falsePositives: hits.length,
      sameAnime: hits.filter((r) => r.hitAnime === r.trueAnime).length,
      medianNearestPhash: median(nearest),
      noRowWithin14: rs.filter((r) => r.rows.length === 0).length,
      hits: hits.map((r) => ({
        src: r.src,
        anime: r.trueAnime,
        hitAnime: r.hitAnime,
        phash: r.rows[0]?.phashDistance,
        dhash: r.rows[0]?.dhashDistance,
        mediaType: r.rows[0]?.mediaType,
      })),
    }
  })
}

/** Positives that landed on the wrong anime (any variant). */
export const wrongHits = (results: QueryResult[]) =>
  results
    .filter(
      (r) =>
        r.group === 'positive' &&
        r.hitAnime !== null &&
        r.hitAnime !== r.trueAnime
    )
    .map((r) => ({
      variant: r.variant,
      src: r.src,
      trueAnime: r.trueAnime,
      hitAnime: r.hitAnime,
    }))
