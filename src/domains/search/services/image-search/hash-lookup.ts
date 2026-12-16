/**
 * Hash lookups of the hash layer 0 (S13, S14): catalog and learned memory,
 * exact and perceptual (original and trimmed variants), reduced to one
 * decision by {@link decideHashOutcome}.
 *
 * @module domains/search/services/image-search/hash-lookup
 */

import type { LearnedRef } from '@search/repositories/learned-image-hash'
import { logger } from '@utils/logger-util'
import { HASH_MAX_PHASH_DISTANCE, HASH_NEAREST_LIMIT } from './hash-config'
import type { HashCandidate } from './hash-decide'
import { type HashOutcome, decideHashOutcome } from './hash-decide-multi'
import type { HashContext, HashDeps } from './hash-types'
import type { ImageInput } from './types'

/** Learned memory is best effort: a failure only drops its candidates. */
const safe = <T>(lookup: Promise<T[]>): Promise<T[]> =>
  lookup.catch((err) => {
    logger.warn({ err }, 'Learned hash lookup failed; ignoring it')
    return []
  })

const catalogExact = (r: { animeId: number; mediaType: string }) =>
  ({
    origin: 'catalog',
    kind: 'exact',
    animeId: r.animeId,
    mediaType: r.mediaType,
  }) satisfies HashCandidate

const catalogNear = (r: {
  animeId: number
  mediaType: string
  phashDistance: number
  dhashDistance: number
}) => ({ ...catalogExact(r), kind: 'perceptual' as const, ...distances(r) })

const distances = (r: { phashDistance: number; dhashDistance: number }) => ({
  phashDistance: r.phashDistance,
  dhashDistance: r.dhashDistance,
})

const learnedCandidate = (
  r: LearnedRef,
  kind: HashCandidate['kind'],
  d?: { phashDistance: number; dhashDistance: number }
): HashCandidate => ({
  origin: 'learned',
  kind,
  animeId: r.animeId,
  learnedId: r.id,
  source: r.source,
  status: r.status,
  ...(d ? distances(d) : {}),
})

/**
 * Finds the anime the catalog and the learned memory agree on for `input`
 * (one, or several to choose from: S19), leaving the computed query hashes in
 * `ctx`.
 */
export async function lookupHash(
  input: ImageInput,
  deps: HashDeps,
  ctx: HashContext
): Promise<HashOutcome | null> {
  if (input.url && !input.bytes) {
    const bySrc = await deps.findBySrc(input.url)
    return decideHashOutcome(bySrc.map(catalogExact))
  }
  if (!input.bytes) return null
  const hashes = await deps.computeQueryHashes(input.bytes)
  ctx.hashes = hashes
  const [catalog, learned] = await Promise.all([
    deps.findBySha256(hashes.sha256),
    safe(deps.learned.findBySha256(hashes.sha256)),
  ])
  const exact = decideHashOutcome([
    ...catalog.map(catalogExact),
    ...learned.map((r) => learnedCandidate(r, 'exact')),
  ])
  if (exact || hashes.lowInformation) return exact

  const queries = hashes.variants.map((v) => ({
    phash: v.phash,
    dhash: v.dhash,
    maxPhashDistance: HASH_MAX_PHASH_DISTANCE,
    limit: HASH_NEAREST_LIMIT,
  }))
  const [nearCatalog, nearLearned] = await Promise.all([
    Promise.all(queries.map((q) => deps.findNearest(q))),
    Promise.all(queries.map((q) => safe(deps.learned.findNearest(q)))),
  ])
  return decideHashOutcome([
    ...nearCatalog.flat().map(catalogNear),
    ...nearLearned.flat().map((r) => learnedCandidate(r, 'perceptual', r)),
  ])
}
