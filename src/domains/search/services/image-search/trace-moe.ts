/**
 * Layer 1 image search provider client: trace.moe scene-matching API.
 *
 * @module domains/search/services/image-search/trace-moe
 */

import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import { capSignal } from './deadline'
import {
  normalizeHit,
  type TraceMoeSearchResult,
  traceMoeResponseSchema,
} from './trace-moe-parse'
import type { ImageInput } from './types'

/** Minimum similarity score considered a high-confidence trace.moe match. */
export const TRACE_MOE_CONFIDENT_SIMILARITY = 0.87

/** Minimum similarity score considered plausible for trace.moe fallback. */
export const TRACE_MOE_MIN_SIMILARITY = 0.75

const DEFAULT_BASE_URL = 'https://api.trace.moe'
const DEFAULT_TIMEOUT_MS = 12_000

export type { TraceMoeHit, TraceMoeSearchResult } from './trace-moe-parse'

/**
 * Query trace.moe for an anime frame match using image bytes or a public URL.
 *
 * Filters out adult (`isAdult === true`) entries and gracefully returns an
 * empty non-confident result on upstream or network failures so the cascade
 * can fall through to Layer 2.
 */
export async function searchTraceMoe(
  input: ImageInput,
  deps?: { fetcher?: typeof fetch; timeoutMs?: number; signal?: AbortSignal }
): Promise<TraceMoeSearchResult> {
  if (!input.bytes && !input.url) {
    return {
      topHit: null,
      confident: false,
      hits: [],
      error: 'Image input requires bytes or url',
    }
  }

  if (deps?.signal?.aborted) {
    return { topHit: null, confident: false, hits: [], error: 'aborted' }
  }

  const baseUrl = (env.TRACE_MOE_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/+$/,
    ''
  )
  const fetcher = deps?.fetcher ?? fetch
  const timeoutMs = deps?.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const headers: Record<string, string> = {}

  if (env.TRACE_MOE_API_KEY) {
    headers['x-trace-key'] = env.TRACE_MOE_API_KEY
  }

  let requestUrl = `${baseUrl}/search?anilistInfo&cutBorders`
  const init: RequestInit = {
    signal: capSignal(timeoutMs, deps?.signal),
    headers,
  }

  if (input.bytes) {
    headers['Content-Type'] = input.mimeType ?? 'image/jpeg'
    init.method = 'POST'
    init.body = input.bytes as BodyInit
  } else if (input.url) {
    requestUrl = `${baseUrl}/search?anilistInfo&cutBorders&url=${encodeURIComponent(input.url)}`
    init.method = 'GET'
  }

  try {
    const response = await fetcher(requestUrl, init)
    if (!response.ok) {
      const error = `trace.moe HTTP ${response.status}`
      logger.warn({ status: response.status }, 'trace.moe request failed')
      return { topHit: null, confident: false, hits: [], error }
    }

    const json: unknown = await response.json()
    const parsed = traceMoeResponseSchema.safeParse(json)
    if (!parsed.success) {
      logger.warn(
        { issues: parsed.error.issues },
        'trace.moe response failed schema validation'
      )
      return {
        topHit: null,
        confident: false,
        hits: [],
        error: 'Invalid trace.moe response format',
      }
    }

    const hits = parsed.data.result
      .map(normalizeHit)
      .filter((hit) => !hit.isAdult)
    const topHit = hits[0] ?? null
    const confident = Boolean(
      topHit && topHit.similarity >= TRACE_MOE_CONFIDENT_SIMILARITY
    )

    if (hits.length === 0 && parsed.data.error) {
      return {
        topHit: null,
        confident: false,
        hits: [],
        error: parsed.data.error,
      }
    }

    return { topHit, confident, hits }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    logger.warn({ err }, 'trace.moe request threw an error')
    return { topHit: null, confident: false, hits: [], error: message }
  }
}
