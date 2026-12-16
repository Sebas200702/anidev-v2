/**
 * Pure decision rule of the hash layer (S13, S14): picks the one anime the
 * catalog and learned candidates agree on, or `null` to run the cascade.
 *
 * Source priority: `user_confirmed` > catalog > `user_corrected` >
 * `llm` / `trace_moe`. Only the best tier present is considered, so an
 * automatic entry that conflicts with a catalog or user entry is ignored.
 * Learned rows are served only when `active` (a correction is `pending` until
 * two distinct users agree).
 *
 * @module domains/search/services/image-search/hash-decide
 */

import type {
  LearnedSource,
  LearnedStatus,
} from '@search/repositories/learned-image-hash'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { HASH_MAX_DHASH_DISTANCE, HASH_MAX_PHASH_DISTANCE } from './hash-config'

/** One catalog or learned row that matched the query image. */
export type HashCandidate = {
  origin: 'catalog' | 'learned'
  kind: 'exact' | 'perceptual'
  animeId: number
  /** Catalog image kind (catalog candidates). */
  mediaType?: string
  /** Learned entry id, source and status (learned candidates). */
  learnedId?: number
  source?: LearnedSource
  status?: LearnedStatus
  /** Hamming distances (perceptual candidates). */
  phashDistance?: number
  dhashDistance?: number
}

/** The reliable answer of the hash layer. */
export type HashDecision = {
  animeId: number
  matchType: NonNullable<ImageSearchResult['matchType']>
  origin: 'catalog' | 'learned'
  /** Catalog image kind, or `learned` for learned entries. */
  mediaType: string
  learnedSource?: LearnedSource
  learnedId?: number
  phashDistance?: number
  dhashDistance?: number
}

const TIER: Record<LearnedSource, number> = {
  user_confirmed: 0,
  user_corrected: 2,
  llm: 3,
  trace_moe: 3,
}
const CATALOG_TIER = 1

export const tierOf = (c: HashCandidate): number =>
  c.origin === 'catalog' || !c.source ? CATALOG_TIER : TIER[c.source]

export const usable = (c: HashCandidate): boolean => {
  if (c.origin === 'learned' && c.status !== 'active') return false
  if (c.kind === 'exact') return true
  return (
    (c.phashDistance ?? Number.POSITIVE_INFINITY) <= HASH_MAX_PHASH_DISTANCE &&
    (c.dhashDistance ?? Number.POSITIVE_INFINITY) <= HASH_MAX_DHASH_DISTANCE
  )
}

export const toDecision = (c: HashCandidate): HashDecision => ({
  animeId: c.animeId,
  matchType: c.kind === 'exact' ? 'exact_match' : 'perceptual_match',
  origin: c.origin,
  mediaType: c.mediaType ?? 'learned',
  ...(c.origin === 'learned'
    ? { learnedSource: c.source, learnedId: c.learnedId }
    : {}),
  ...(c.kind === 'perceptual'
    ? { phashDistance: c.phashDistance, dhashDistance: c.dhashDistance }
    : {}),
})

/**
 * Decides the hash-layer answer from every candidate found. Candidates are
 * given in lookup order (catalog first); an exact candidate of the winning
 * tier beats a perceptual one, and in-range perceptual candidates of the
 * winning tier must all point to one anime.
 */
export function decideHash(candidates: HashCandidate[]): HashDecision | null {
  const valid = candidates.filter(usable)
  if (valid.length === 0) return null
  const bestTier = Math.min(...valid.map(tierOf))
  const top = valid.filter((c) => tierOf(c) === bestTier)
  const exact = top.find((c) => c.kind === 'exact')
  if (exact) return toDecision(exact)
  if (new Set(top.map((c) => c.animeId)).size !== 1) return null
  const best = [...top].sort(
    (a, b) => (a.phashDistance ?? 0) - (b.phashDistance ?? 0)
  )[0]
  return best ? toDecision(best) : null
}
