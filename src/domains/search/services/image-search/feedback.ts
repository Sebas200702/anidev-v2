/**
 * User feedback on image search results (S14): an opaque token ties a
 * response to its query hashes (kept in Dragonfly for one hour); a signed-in
 * user can then confirm, reject or correct the answer.
 *
 * @module domains/search/services/image-search/feedback
 */

import { cacheGet } from '@lib/cache/cache-primitives'
import { learnedImageHashRepository } from '@search/repositories/learned-image-hash'
import type {
  ImageSearchFeedbackResult,
  ImageSearchFeedbackVerdict,
} from '@search/schemas/image-search-feedback-schema'
import { DomainError, ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { HASH_MAX_DHASH_DISTANCE, HASH_MAX_PHASH_DISTANCE } from './hash-config'
import { type FeedbackPayload, keyOf } from './feedback-token'

export { attachFeedbackToken, FEEDBACK_TTL_SECONDS } from './feedback-token'

/** Injectable collaborators of {@link submitFeedback}. */
export type FeedbackDeps = {
  cacheGet?: <T>(key: string) => Promise<T | null>
  repo?: Pick<
    typeof learnedImageHashRepository,
    'confirm' | 'pick' | 'correct' | 'reject' | 'isEligibleAnime'
  >
}

/** One user's verdict on a previously returned result. */
export type FeedbackInput = {
  token: string
  verdict: ImageSearchFeedbackVerdict
  malId?: number
  userId: string
}

const needsResult = (payload: FeedbackPayload): number => {
  if (payload.malId === null) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'This search returned no result to give feedback on'
    )
  }
  return payload.malId
}

/** The anime a `confirm` applies to: the picked candidate (S19) or the result. */
const confirmTarget = (payload: FeedbackPayload, malId?: number): number => {
  if (malId === undefined || !payload.candidateMalIds) {
    return needsResult(payload)
  }
  if (!payload.candidateMalIds.includes(malId)) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'malId is not one of the candidates of this search'
    )
  }
  return malId
}

/**
 * Applies a verdict: `confirm` stores a `user_confirmed` entry (for the picked
 * candidate of a multi-anime answer it is `pending` until two distinct users
 * pick the same anime, S20), `reject`
 * disables the automatic entries, `correct` stores a `pending`
 * `user_corrected` entry that is served once two distinct users agree.
 *
 * @throws {DomainError} `MEDIA_NOT_FOUND` for a missing or expired token,
 * `ANIME_NOT_FOUND` for a corrected anime that is missing or adult
 * @throws {ValidationError} When the verdict needs a result or a `malId`
 */
export async function submitFeedback(
  input: FeedbackInput,
  deps: FeedbackDeps = {}
): Promise<ImageSearchFeedbackResult> {
  const repo = deps.repo ?? learnedImageHashRepository
  const payload = await (deps.cacheGet ?? cacheGet)<FeedbackPayload>(
    keyOf(input.token)
  )
  if (!payload) {
    throw new DomainError(
      ErrorCodes.MEDIA_NOT_FOUND,
      'Feedback token not found or expired'
    )
  }
  const image = {
    sha256: payload.sha256,
    phash: BigInt(payload.phash),
    dhash: BigInt(payload.dhash),
  }
  const { userId, verdict } = input
  // A near-uniform image has no meaningful hash: never store a vote for it.
  if (payload.lowInformation && verdict !== 'reject') {
    return { verdict, pending: false }
  }

  if (verdict === 'reject') {
    await repo.reject({
      ...image,
      animeId: needsResult(payload),
      maxPhashDistance: HASH_MAX_PHASH_DISTANCE,
      maxDhashDistance: HASH_MAX_DHASH_DISTANCE,
    })
    return { verdict, pending: false }
  }
  if (verdict === 'confirm') {
    const animeId = confirmTarget(payload, input.malId)
    // A picked candidate may have become ineligible since the token was issued.
    if (animeId !== payload.malId && !(await repo.isEligibleAnime(animeId))) {
      throw new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'Anime not found')
    }
    // A pick on a multi-anime answer needs a 2nd distinct user (S20).
    if (payload.candidateMalIds && input.malId !== undefined) {
      const { activated } = await repo.pick({ ...image, animeId, userId })
      return { verdict, pending: !activated }
    }
    await repo.confirm({ ...image, animeId, userId })
    return { verdict, pending: false }
  }
  if (input.malId === undefined) {
    throw new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'malId is required to correct a result'
    )
  }
  if (input.malId === payload.malId) {
    await repo.confirm({ ...image, animeId: input.malId, userId })
    return { verdict, pending: false }
  }
  if (!(await repo.isEligibleAnime(input.malId))) {
    throw new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'Anime not found')
  }
  const { activated } = await repo.correct({
    ...image,
    animeId: input.malId,
    userId,
  })
  return { verdict, pending: !activated }
}
