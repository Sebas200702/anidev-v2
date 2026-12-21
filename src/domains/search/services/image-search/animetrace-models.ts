/**
 * AnimeTrace model discovery, cached for 6 hours.
 *
 * @module domains/search/services/image-search/animetrace-models
 */

import { cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import { withCache } from '@lib/cache/cache-store'
import type { CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { logger } from '@utils/logger-util'
import type { z } from 'zod'
import {
  type modelEntrySchema,
  modelListResponseSchema,
} from './animetrace-schemas'
import {
  assertNotAborted,
  canRotate,
  DEFAULT_TIMEOUT_MS,
  getBaseUrl,
  NonRetryableAnimeTraceError,
} from './animetrace-shared'
import { capSignal } from './deadline'
import { proxyFetch } from './proxy-fetch'
import { getScraperProxyPool, type ProxyPool } from './proxy-pool'
import type { ProxyFetcher } from './types'

const MODELS_CACHE_KEY = `image-search:animetrace:models:v${CACHE_VERSIONS.imageSearchModels}`
const MODELS_CACHE_TTL_SECONDS = 21_600 as CacheTtl

function extractModelNames(
  entries: z.infer<typeof modelEntrySchema>[]
): string[] {
  const enabled = entries.filter(
    (entry) => typeof entry === 'string' || entry.enabled !== false
  )

  const sorted = [...enabled].sort((a, b) => {
    const aDefault = typeof a === 'object' && a.default === true ? 1 : 0
    const bDefault = typeof b === 'object' && b.default === true ? 1 : 0
    return bDefault - aDefault
  })

  const seen = new Set<string>()
  for (const entry of sorted) {
    const raw =
      typeof entry === 'string'
        ? entry
        : (entry.id ?? entry.model ?? entry.name ?? '')
    const trimmed = raw.trim()
    if (trimmed) {
      seen.add(trimmed)
    }
  }
  return Array.from(seen)
}

async function fetchAnimeTraceModels(
  fetcher: ProxyFetcher,
  pool: ProxyPool,
  signal?: AbortSignal
): Promise<string[]> {
  const url = `${getBaseUrl()}/v1/model/list`
  try {
    return await pool.runWithRotation(
      async (proxyUrl) => {
        assertNotAborted(signal)
        const response = await fetcher(
          url,
          { method: 'GET', signal: capSignal(DEFAULT_TIMEOUT_MS, signal) },
          proxyUrl
        )
        if (!response.ok) {
          if (response.status === 429 || response.status >= 500) {
            throw new Error(`AnimeTrace model list HTTP ${response.status}`)
          }
          throw new NonRetryableAnimeTraceError(
            `AnimeTrace model list HTTP ${response.status}`
          )
        }

        const json: unknown = await response.json()
        const parsed = modelListResponseSchema.safeParse(json)
        if (!parsed.success || !parsed.data.data) {
          throw new NonRetryableAnimeTraceError(
            'Invalid AnimeTrace model list response'
          )
        }

        return extractModelNames(parsed.data.data)
      },
      { shouldRotate: (err) => canRotate(err, signal) }
    )
  } catch (err) {
    logger.warn({ err }, 'Failed to fetch AnimeTrace model list')
    return []
  }
}

/**
 * Fetch available AnimeTrace model identifiers dynamically, cached for 6 hours.
 *
 * Falls back cleanly to a direct fetch when the cache layer throws.
 */
export async function getAnimeTraceModels(deps?: {
  fetcher?: ProxyFetcher
  pool?: ProxyPool
  signal?: AbortSignal
}): Promise<string[]> {
  const signal = deps?.signal
  const fetcher = deps?.fetcher ?? proxyFetch
  const pool = deps?.pool ?? getScraperProxyPool()

  try {
    return await withCache<string[]>({
      key: MODELS_CACHE_KEY,
      getCache: (key) => cacheGet<string[]>(key),
      setCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: MODELS_CACHE_TTL_SECONDS }),
      compute: () => fetchAnimeTraceModels(fetcher, pool, signal),
      shouldCache: (models) => models.length > 0,
    })
  } catch (err) {
    logger.warn(
      { err },
      'AnimeTrace model cache failed; falling back to direct fetch'
    )
    return fetchAnimeTraceModels(fetcher, pool, signal)
  }
}
