/**
 * Layer 0 of the image search (S13, S14): SHA-256 identity (`exact_match`) and
 * pHash/dHash similarity (`perceptual_match`) against the indexed catalog
 * images and the learned memory. Runs on the RAW upload bytes before
 * normalization, trying the original and the border-trimmed variant. Any
 * error, timeout or unreliable match yields `null` so the cascade runs
 * unchanged.
 *
 * @module domains/search/services/image-search/hash-step
 */

import { animeRepository } from '@anime/repositories/anime'
import { computeQueryHashes } from '@lib/image-hash'
import { animeFranchiseRepository } from '@search/repositories/anime-franchise'
import { imageHashRepository } from '@search/repositories/image-hash'
import { learnedImageHashRepository } from '@search/repositories/learned-image-hash'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import type { Deadline } from './deadline'
import { HASH_STEP_TIMEOUT_MS } from './hash-config'
import { lookupHash } from './hash-lookup'
import { resolveMulti } from './hash-multi'
import { withFranchise } from './hash-franchise'
import { singleResult } from './hash-result'
import type { HashContext, HashDeps } from './hash-types'
import type { ImageInput } from './types'

export type { HashContext, HashDeps } from './hash-types'

/** Production collaborators of the hash step. */
export const defaultHashDeps = (hydrate: HashDeps['hydrate']): HashDeps => ({
  computeQueryHashes,
  findBySha256: imageHashRepository.findBySha256,
  findBySrc: imageHashRepository.findBySrc,
  findNearest: imageHashRepository.findNearest,
  groupByFranchise: animeFranchiseRepository.groupByFranchise,
  franchiseComponents: animeFranchiseRepository.franchiseComponents,
  learned: learnedImageHashRepository,
  findAnimeByMalIds: animeRepository.getManyAnimeByMalIds,
  hydrate,
})

type Resolved = { result: ImageSearchResult; learnedId?: number }

async function resolve(
  input: ImageInput,
  deps: HashDeps,
  ctx: HashContext
): Promise<Resolved | null> {
  const outcome = await lookupHash(input, deps, ctx)
  if (!outcome) return null
  if (outcome.kind === 'multi') {
    const result = await resolveMulti(outcome.decisions, deps)
    return result ? { result } : null
  }
  const found = outcome.decision
  const rows = await deps.findAnimeByMalIds([found.animeId])
  const results = await deps.hydrate(rows)
  if (results.length === 0) return null
  const result = await withFranchise(
    singleResult(found, results),
    { seeds: [found.animeId], probableId: found.animeId, exact: true },
    deps
  )
  return { result, learnedId: found.learnedId }
}

/**
 * Runs layer 0 on the raw input. Never throws; returns the finished
 * `layer: 'hash'` result on a reliable match, otherwise `null`. The computed
 * query hashes are left in `ctx` for the write-back and feedback of the same
 * request.
 */
export async function hashStep(
  input: ImageInput,
  deps: HashDeps,
  deadline: Deadline,
  ctx: HashContext = {}
): Promise<ImageSearchResult | null> {
  const timeoutMs = Math.min(deadline.remaining(), HASH_STEP_TIMEOUT_MS)
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'timeout'>((done) => {
    timer = setTimeout(() => done('timeout'), timeoutMs)
  })
  try {
    const hit = await Promise.race([resolve(input, deps, ctx), timeout])
    if (hit === 'timeout') {
      logger.warn({ timeoutMs }, 'Image hash step timed out; using cascade')
      return null
    }
    if (!hit) return null
    if (hit.learnedId !== undefined) {
      deps.learned.incrementHit(hit.learnedId).catch((err) => {
        logger.warn({ err }, 'Learned hash hit count failed')
      })
    }
    return hit.result
  } catch (err) {
    logger.warn({ err }, 'Image hash step failed; continuing with cascade')
    return null
  } finally {
    clearTimeout(timer)
  }
}
