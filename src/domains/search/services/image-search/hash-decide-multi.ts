/**
 * Multi-anime decision of the hash layer (S19): when the best tier of
 * candidates points to more than one distinct anime (the same artwork listed
 * under several catalog entries), the layer answers with all of them instead
 * of falling through to the paid cascade. Single-anime outcomes are exactly
 * the {@link decideHash} decision.
 *
 * @module domains/search/services/image-search/hash-decide-multi
 */

import {
  type HashCandidate,
  type HashDecision,
  decideHash,
  tierOf,
  toDecision,
  usable,
} from './hash-decide'

/** Most distinct anime a multi answer carries (bounds the franchise walk). */
export const HASH_MAX_CANDIDATE_ANIME = 20

/** What the hash layer decided: one anime, or several to choose from. */
export type HashOutcome =
  | { kind: 'single'; decision: HashDecision }
  | { kind: 'multi'; decisions: HashDecision[] }

/** Sort key of a match: exact before perceptual, then pHash, then dHash. */
export const matchRank = (d: HashDecision): [number, number, number] => [
  d.matchType === 'exact_match' ? 0 : 1,
  d.phashDistance ?? 0,
  d.dhashDistance ?? 0,
]

/** Compares two {@link matchRank} keys. */
export const compareRank = (
  a: [number, number, number],
  b: [number, number, number]
): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

/** Best decision of each distinct anime of the winning tier, best first. */
function perAnime(candidates: HashCandidate[]): HashDecision[] {
  const valid = candidates.filter(usable)
  if (valid.length === 0) return []
  const bestTier = Math.min(...valid.map(tierOf))
  const top = valid.filter((c) => tierOf(c) === bestTier)
  const exact = top.filter((c) => c.kind === 'exact')
  const best = new Map<number, HashDecision>()
  for (const c of exact.length > 0 ? exact : top) {
    const d = toDecision(c)
    const prev = best.get(d.animeId)
    if (!prev || compareRank(matchRank(d), matchRank(prev)) < 0) {
      best.set(d.animeId, d)
    }
  }
  return [...best.values()]
    .sort(
      (a, b) => compareRank(matchRank(a), matchRank(b)) || a.animeId - b.animeId
    )
    .slice(0, HASH_MAX_CANDIDATE_ANIME)
}

/**
 * Decides the hash-layer outcome: `multi` when the winning tier holds more
 * than one distinct anime, otherwise the {@link decideHash} decision.
 */
export function decideHashOutcome(
  candidates: HashCandidate[]
): HashOutcome | null {
  const decisions = perAnime(candidates)
  if (decisions.length > 1) return { kind: 'multi', decisions }
  const decision = decideHash(candidates)
  return decision ? { kind: 'single', decision } : null
}
