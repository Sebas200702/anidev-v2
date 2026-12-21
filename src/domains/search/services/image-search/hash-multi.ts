/**
 * Multi-anime answer of the hash layer (S19): candidates grouped by franchise
 * and ordered deterministically (best match, then popularity).
 *
 * @module domains/search/services/image-search/hash-multi
 */

import type { AnimeDB } from '@anime/types'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import { compareRank, matchRank } from './hash-decide-multi'
import type { HashDecision } from './hash-decide'
import { withFranchise } from './hash-franchise'
import { multiResult, singleResult } from './hash-result'
import type { HashDeps } from './hash-types'

type Candidate = {
  decision: HashDecision
  row: AnimeDB
  card: ImageSearchResult['results'][number]
}

const popularity = (c: Candidate) => c.row.members ?? 0

const byCandidate = (a: Candidate, b: Candidate) =>
  compareRank(matchRank(a.decision), matchRank(b.decision)) ||
  popularity(b) - popularity(a) ||
  a.decision.animeId - b.decision.animeId

/** Phash bits the best match must lead the runner-up by to be "likely" (S25). */
const PROBABLE_PHASH_LEAD = 2

/** The best candidate is singled out by the hash, not just sorted first. */
function separated(group: Candidate[]): boolean {
  const [a, b] = group
  if (!a || !b) return false
  const ra = matchRank(a.decision)
  const rb = matchRank(b.decision)
  return (
    ra[0] < rb[0] || (ra[0] === rb[0] && rb[1] - ra[1] >= PROBABLE_PHASH_LEAD)
  )
}

const bestOf = (g: Candidate[]): Candidate => g[0] as Candidate

/** Most popular candidate of a group (first when tied); none when empty. */
export const topOf = (g: Candidate[]): Candidate | undefined => {
  const [first] = g
  if (!first) return undefined
  return g.reduce(
    (top, c) => (popularity(c) > popularity(top) ? c : top),
    first
  )
}

/** Groups by their best member's match, then their most popular member. */
const byGroup = (a: Candidate[], b: Candidate[]) =>
  compareRank(matchRank(bestOf(a).decision), matchRank(bestOf(b).decision)) ||
  Math.max(...b.map(popularity)) - Math.max(...a.map(popularity)) ||
  bestOf(a).decision.animeId - bestOf(b).decision.animeId

/** Franchise components; a failed query degrades to one group per anime. */
async function componentsOf(
  ids: number[],
  deps: HashDeps
): Promise<number[][]> {
  try {
    return deps.groupByFranchise
      ? await deps.groupByFranchise(ids)
      : ids.map((id) => [id])
  } catch (err) {
    logger.warn({ err }, 'Franchise grouping failed; one group per anime')
    return ids.map((id) => [id])
  }
}

/**
 * Builds the hash answer for several matched anime. Adult or unknown anime
 * (dropped by the franchise query or the catalog) are excluded; when only one
 * anime is left the answer is the ordinary single-anime one.
 */
export async function resolveMulti(
  decisions: HashDecision[],
  deps: HashDeps
): Promise<ImageSearchResult | null> {
  const ids = decisions.map((d) => d.animeId)
  const [components, rows] = await Promise.all([
    componentsOf(ids, deps),
    deps.findAnimeByMalIds(ids),
  ])
  const cards = await deps.hydrate(rows)
  const rowOf = new Map(rows.map((r) => [r.malId, r]))
  const cardOf = new Map(cards.map((c) => [c.malId, c]))
  const eligible = new Set(components.flat())
  const make = (animeId: number): Candidate | null => {
    const decision = decisions.find((d) => d.animeId === animeId)
    const row = rowOf.get(animeId)
    const card = cardOf.get(animeId)
    return decision && row && card && eligible.has(animeId)
      ? { decision, row, card }
      : null
  }
  const groups = components
    .map((group) => group.flatMap((id) => make(id) ?? []).sort(byCandidate))
    .filter((g) => g.length > 0)
    .sort(byGroup)
  const first = groups[0]?.[0]
  if (!first) return null
  if (groups.length === 1 && groups[0]?.length === 1) {
    return singleResult(first.decision, [first.card])
  }
  const candidateGroups = groups.map((g) => ({
    franchise: topOf(g)?.card.title ?? '',
    results: g.map((c) => c.card),
  }))
  const answer = multiResult(first.decision, candidateGroups)
  // One franchise, several entries: the franchise is the answer (S25).
  return groups.length === 1
    ? withFranchise(
        answer,
        {
          seeds: groups[0]?.map((c) => c.decision.animeId) ?? [],
          name: candidateGroups[0]?.franchise,
          probableId: separated(groups[0] ?? [])
            ? first.decision.animeId
            : null,
        },
        deps
      )
    : answer
}
