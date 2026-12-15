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
import { imageHashRepository } from '@search/repositories/image-hash'
import { learnedImageHashRepository } from '@search/repositories/learned-image-hash'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import type { Deadline } from './deadline'
import { HASH_STEP_TIMEOUT_MS } from './hash-config'
import type { HashDecision } from './hash-decide'
import { lookupHash } from './hash-lookup'
import type { HashContext, HashDeps } from './hash-types'
import type { ImageInput } from './types'

export type { HashContext, HashDeps } from './hash-types'

/** Production collaborators of the hash step. */
export const defaultHashDeps = (hydrate: HashDeps['hydrate']): HashDeps => ({
  computeQueryHashes,
  findBySha256: imageHashRepository.findBySha256,
  findBySrc: imageHashRepository.findBySrc,
  findNearest: imageHashRepository.findNearest,
  learned: learnedImageHashRepository,
  findAnimeByMalIds: animeRepository.getManyAnimeByMalIds,
  hydrate,
})

async function resolve(input: ImageInput, deps: HashDeps, ctx: HashContext) {
  const found = await lookupHash(input, deps, ctx)
  if (!found) return null
  const rows = await deps.findAnimeByMalIds([found.animeId])
  const results = await deps.hydrate(rows)
  return results.length > 0 ? { found, results } : null
}

const toHashMatch = (
  d: HashDecision
): NonNullable<ImageSearchResult['hashMatch']> => ({
  mediaType: d.mediaType,
  origin: d.origin,
  ...(d.learnedSource ? { learnedSource: d.learnedSource } : {}),
  ...(d.matchType === 'perceptual_match'
    ? { phashDistance: d.phashDistance, dhashDistance: d.dhashDistance }
    : {}),
})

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
    const { found } = hit
    if (found.learnedId !== undefined) {
      deps.learned.incrementHit(found.learnedId).catch((err) => {
        logger.warn({ err }, 'Learned hash hit count failed')
      })
    }
    return {
      layer: 'hash',
      confident: true,
      layersTried: ['hash'],
      results: hit.results,
      traceMoe: null,
      detections: [],
      llmHint: null,
      matchType: found.matchType,
      hashMatch: toHashMatch(found),
    }
  } catch (err) {
    logger.warn({ err }, 'Image hash step failed; continuing with cascade')
    return null
  } finally {
    clearTimeout(timer)
  }
}
