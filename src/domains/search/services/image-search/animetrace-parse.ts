/**
 * Response handling of the AnimeTrace search call.
 *
 * @module domains/search/services/image-search/animetrace-parse
 */

import { animeTraceSearchResponseSchema } from './animetrace-schemas'
import {
  hasQuotaStopCode,
  NonRetryableAnimeTraceError,
  QUOTA_STOP_CODES,
  ROTATE_CODES,
} from './animetrace-shared'
import type { AnimeTraceDetection } from './animetrace-types'

/**
 * Turns an AnimeTrace search response into detections. Throws a plain error
 * for retryable failures (429, 5xx, rotate codes) and a non-retryable one for
 * quota stops and malformed answers.
 */
export async function parseSearchResponse(
  response: Response
): Promise<AnimeTraceDetection[]> {
  if (!response.ok) {
    if (response.status === 429 && (await hasQuotaStopCode(response))) {
      throw new NonRetryableAnimeTraceError(
        'AnimeTrace quota exhausted code 17737'
      )
    }
    if (response.status === 429 || response.status >= 500) {
      throw new Error(`AnimeTrace HTTP ${response.status}`)
    }
    throw new NonRetryableAnimeTraceError(`AnimeTrace HTTP ${response.status}`)
  }

  const json: unknown = await response.json()
  const parsed = animeTraceSearchResponseSchema.safeParse(json)
  if (!parsed.success) {
    throw new NonRetryableAnimeTraceError('Invalid AnimeTrace response format')
  }

  const { code, message, data } = parsed.data
  if (code !== undefined && QUOTA_STOP_CODES.has(code)) {
    throw new NonRetryableAnimeTraceError(
      `AnimeTrace quota exhausted code ${code}`
    )
  }
  if (code !== undefined && ROTATE_CODES.has(code)) {
    throw new Error(`AnimeTrace rate limit code ${code}`)
  }

  if (!data) {
    throw new NonRetryableAnimeTraceError(
      message ?? `AnimeTrace error code ${code ?? 'unknown'}`
    )
  }

  return data.map((box) => ({
    box: box.box,
    notConfident: box.not_confident,
    characters: box.character.map((c) => ({
      work: c.work,
      character: c.character,
    })),
  }))
}
