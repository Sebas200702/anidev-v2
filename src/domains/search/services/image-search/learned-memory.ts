/**
 * Write-back of the learned memory (S14): a confident `trace_moe` answer, or a
 * `vision_llm` one a grounded match confirmed against our own cover, for an
 * uploaded image is stored with the image's hashes so a re-upload is answered
 * by the hash layer. A model alone is wrong with high confidence too often to
 * be learned. Fire-and-forget: it never delays or fails a search.
 *
 * @module domains/search/services/image-search/learned-memory
 */

import { computeQueryHashes, type QueryHashes } from '@lib/image-hash'
import { learnedImageHashRepository } from '@search/repositories/learned-image-hash'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import { LEARNED_AUTOMATIC_CAP } from './hash-config'
import type { HashContext } from './hash-types'
import type { ImageInput } from './types'

/** Injectable collaborators of the write-back. */
export type LearnedMemoryDeps = {
  computeQueryHashes?: typeof computeQueryHashes
  record?: typeof learnedImageHashRepository.record
}

/**
 * Hashes of the raw query bytes: the ones the hash step left in `ctx`, else
 * computed now (and kept in `ctx`). `null` for URL-only inputs.
 */
export async function resolveQueryHashes(
  input: ImageInput,
  ctx: HashContext,
  compute: typeof computeQueryHashes = computeQueryHashes
): Promise<QueryHashes | null> {
  if (ctx.hashes) return ctx.hashes
  if (!input.bytes) return null
  ctx.hashes = await compute(input.bytes)
  return ctx.hashes
}

const SOURCE_OF_LAYER = { vision_llm: 'llm', trace_moe: 'trace_moe' } as const

/**
 * Records the top anime of a confident `trace_moe` or cover-matched
 * `vision_llm` result for a bytes input (never a hash hit, a URL-only input or a low-information
 * image, nor a grouped franchise-only answer, S23). Resolves once done and never rejects; errors are logged.
 */
export async function writeBackLearned(
  result: ImageSearchResult,
  input: ImageInput,
  ctx: HashContext,
  deps: LearnedMemoryDeps = {}
): Promise<void> {
  const source =
    result.layer === 'vision_llm' || result.layer === 'trace_moe'
      ? SOURCE_OF_LAYER[result.layer]
      : null
  const animeId = result.results[0]?.malId
  if (
    !(source && result.confident && input.bytes) ||
    (source === 'llm' && !ctx.coverMatch) ||
    result.candidateGroups ||
    animeId === undefined
  ) {
    return
  }
  try {
    const hashes = await resolveQueryHashes(input, ctx, deps.computeQueryHashes)
    const original = hashes?.variants.find((v) => v.label === 'original')
    if (!(hashes && original) || hashes.lowInformation) return
    await (deps.record ?? learnedImageHashRepository.record)({
      sha256: hashes.sha256,
      phash: original.phash,
      dhash: original.dhash,
      animeId,
      source,
      status: 'active',
      capAutomatic: LEARNED_AUTOMATIC_CAP,
    })
  } catch (err) {
    logger.warn({ err }, 'Learned hash write-back failed')
  }
}
