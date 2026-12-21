/**
 * Feedback tokens of the image search (S14): an opaque token ties a response
 * to its query hashes, kept in Dragonfly for one hour.
 *
 * @module domains/search/services/image-search/feedback-token
 */

import { randomUUID } from 'node:crypto'
import { cacheSet } from '@lib/cache/cache-primitives'
import type { CacheTtl } from '@lib/cache/config'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import type { HashContext } from './hash-types'
import { resolveQueryHashes } from './learned-memory'
import type { ImageInput } from './types'

/** How long a feedback token stays valid: one hour. */
export const FEEDBACK_TTL_SECONDS = 3600

export const keyOf = (token: string) => `image-search:feedback:${token}`

/** What a token remembers about its response (bigints as decimal strings). */
export type FeedbackPayload = {
  sha256: string
  phash: string
  dhash: string
  malId: number | null
  /** Anime a user may confirm on a multi-anime answer (S19). */
  candidateMalIds?: number[]
  layer: string
  /** Near-uniform image: never stored as a vote. */
  lowInformation: boolean
}

/** Injectable cache write of {@link attachFeedbackToken}. */
export type FeedbackIssueDeps = {
  cacheSet?: <T>(
    key: string,
    value: T,
    options: { ttlSeconds: CacheTtl }
  ) => Promise<void>
  computeQueryHashes?: Parameters<typeof resolveQueryHashes>[2]
}

async function storePayload(
  token: string,
  result: ImageSearchResult,
  input: ImageInput,
  ctx: HashContext,
  deps: FeedbackIssueDeps
): Promise<void> {
  try {
    const hashes = await resolveQueryHashes(input, ctx, deps.computeQueryHashes)
    const original = hashes?.variants.find((v) => v.label === 'original')
    if (!(hashes && original)) return
    const payload: FeedbackPayload = {
      sha256: hashes.sha256,
      phash: original.phash.toString(),
      dhash: original.dhash.toString(),
      // A multi-anime answer has no single result to vote on (S19).
      malId: result.candidateGroups ? null : (result.results[0]?.malId ?? null),
      ...(result.candidateGroups
        ? { candidateMalIds: result.results.map((c) => c.malId) }
        : {}),
      layer: result.layer,
      lowInformation: hashes.lowInformation,
    }
    await (deps.cacheSet ?? cacheSet)(keyOf(token), payload, {
      ttlSeconds: FEEDBACK_TTL_SECONDS as CacheTtl,
    })
  } catch (err) {
    logger.warn({ err }, 'Image search feedback token not stored')
  }
}

/**
 * Adds a `feedbackToken` to the response of a bytes input and stores its
 * payload in the background (the response never waits for it). URL-only
 * inputs are returned unchanged.
 */
export function attachFeedbackToken(
  result: ImageSearchResult,
  input: ImageInput,
  ctx: HashContext,
  deps: FeedbackIssueDeps = {}
): ImageSearchResult {
  if (!input.bytes) return result
  const token = randomUUID()
  void storePayload(token, result, input, ctx, deps)
  return { ...result, feedbackToken: token }
}
