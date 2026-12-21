/**
 * Layer 2 image search provider client: AnimeTrace character/work recognition
 * with dynamic model discovery and rotating proxy support.
 *
 * @module domains/search/services/image-search/animetrace
 */

import { logger } from '@utils/logger-util'
import { getAnimeTraceModels } from './animetrace-models'
import { parseSearchResponse } from './animetrace-parse'
import {
  assertNotAborted,
  buildSearchFormData,
  canRotate,
  DEFAULT_TIMEOUT_MS,
  extractWorkTitles,
  getBaseUrl,
} from './animetrace-shared'
import type { AnimeTraceSearchResult } from './animetrace-types'
import { capSignal } from './deadline'
import { proxyFetch } from './proxy-fetch'
import { getScraperProxyPool, type ProxyPool } from './proxy-pool'
import type { ImageInput, ProxyFetcher } from './types'

export { getAnimeTraceModels } from './animetrace-models'
export type {
  AnimeTraceCharacter,
  AnimeTraceDetection,
  AnimeTraceSearchResult,
} from './animetrace-types'

/**
 * Query AnimeTrace for character and work recognition using rotating proxies.
 *
 * Rotates proxies on HTTP 429/5xx, network errors, and AnimeTrace quota/load
 * codes (`17728`, `17731`). Returns an empty non-confident result on failure.
 */
export async function searchAnimeTrace(
  input: ImageInput,
  deps?: {
    fetcher?: ProxyFetcher
    pool?: ProxyPool
    model?: string
    timeoutMs?: number
    signal?: AbortSignal
  }
): Promise<AnimeTraceSearchResult> {
  if (!input.bytes && !input.url) {
    return {
      detections: [],
      confident: false,
      workTitles: [],
      error: 'Image input requires bytes or url',
    }
  }

  const signal = deps?.signal
  if (signal?.aborted) {
    return {
      detections: [],
      confident: false,
      workTitles: [],
      error: 'aborted',
    }
  }

  const fetcher = deps?.fetcher ?? proxyFetch
  const pool = deps?.pool ?? getScraperProxyPool()
  const timeoutMs = deps?.timeoutMs ?? DEFAULT_TIMEOUT_MS

  let model = deps?.model
  if (!model) {
    const models = await getAnimeTraceModels({ fetcher, pool, signal })
    model = models[0]
  }

  const url = `${getBaseUrl()}/v1/search`

  try {
    const detections = await pool.runWithRotation(
      async (proxyUrl) => {
        assertNotAborted(signal)
        const response = await fetcher(
          url,
          {
            method: 'POST',
            body: buildSearchFormData(input, model),
            signal: capSignal(timeoutMs, signal),
          },
          proxyUrl
        )

        return parseSearchResponse(response)
      },
      { shouldRotate: (err) => canRotate(err, signal) }
    )

    const confident = detections.some(
      (d) => !d.notConfident && d.characters.length > 0
    )
    const workTitles = extractWorkTitles(detections)

    return { detections, confident, workTitles }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    logger.warn({ err }, 'AnimeTrace search failed')
    return {
      detections: [],
      confident: false,
      workTitles: [],
      error: message,
    }
  }
}
