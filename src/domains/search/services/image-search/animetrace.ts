/**
 * Layer 2 image search provider client: AnimeTrace character/work recognition
 * with dynamic model discovery and rotating proxy support.
 *
 * @module domains/search/services/image-search/animetrace
 */

import { env } from '@config/env'
import { cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import { withCache } from '@lib/cache/cache-store'
import type { CacheTtl } from '@lib/cache/config'
import { logger } from '@utils/logger-util'
import { z } from 'zod'
import { capSignal } from './deadline'
import { proxyFetch } from './proxy-fetch'
import { getScraperProxyPool, type ProxyPool } from './proxy-pool'
import type { ImageInput, ProxyFetcher } from './types'

const DEFAULT_BASE_URL = 'https://api.animetrace.com'
const DEFAULT_TIMEOUT_MS = 8_000
const MODELS_CACHE_KEY = 'image-search:animetrace:models:v2'
const MODELS_CACHE_TTL_SECONDS = 21_600 as CacheTtl
const ROTATE_CODES = new Set([17728, 17731])
/** Quota exhausted (measured as HTTP 429 code 17737): retrying only burns budget. */
const QUOTA_STOP_CODES = new Set([17737])

const modelEntrySchema = z.union([
  z.string(),
  z.object({
    id: z.string().optional(),
    model: z.string().optional(),
    name: z.string().optional(),
    enabled: z.boolean().optional(),
    default: z.boolean().optional(),
  }),
])

const modelListResponseSchema = z.object({
  code: z.number().optional(),
  message: z.string().optional(),
  data: z.array(modelEntrySchema).optional(),
})

const animeTraceCharacterSchema = z.object({
  work: z.string().default(''),
  character: z.string().default(''),
})

const animeTraceBoxSchema = z.object({
  box: z.array(z.number()).default([]),
  not_confident: z.boolean().optional().default(false),
  character: z.array(animeTraceCharacterSchema).default([]),
})

const animeTraceSearchResponseSchema = z.object({
  code: z.number().optional(),
  message: z.string().optional(),
  data: z.array(animeTraceBoxSchema).optional(),
})

/** Character/work prediction within a single AnimeTrace detection box. */
export type AnimeTraceCharacter = {
  work: string
  character: string
}

/** Normalized AnimeTrace bounding box detection. */
export type AnimeTraceDetection = {
  box: number[]
  notConfident: boolean
  characters: AnimeTraceCharacter[]
}

/** Result returned by {@link searchAnimeTrace}. */
export type AnimeTraceSearchResult = {
  detections: AnimeTraceDetection[]
  confident: boolean
  workTitles: string[]
  error?: string
}

class NonRetryableAnimeTraceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NonRetryableAnimeTraceError'
  }
}

function getBaseUrl(): string {
  return (env.ANIMETRACE_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
}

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

/** Rotation predicate: retry unless the error is final or the signal fired. */
function canRotate(err: unknown, signal?: AbortSignal): boolean {
  return !(err instanceof NonRetryableAnimeTraceError) && !signal?.aborted
}

/** Throws a non-retryable error when the external signal already fired. */
/** `true` when a 429 body carries a quota-stop code (never throws). */
async function hasQuotaStopCode(response: Response): Promise<boolean> {
  try {
    const body = (await response.json()) as { code?: unknown }
    return typeof body.code === 'number' && QUOTA_STOP_CODES.has(body.code)
  } catch {
    return false
  }
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new NonRetryableAnimeTraceError('aborted')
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

function buildSearchFormData(
  input: ImageInput,
  model: string | undefined
): FormData {
  const form = new FormData()
  form.append('is_multi', '1')
  form.append('ai_detect', '1')
  if (model) {
    form.append('model', model)
  }

  if (input.bytes) {
    const blob = new Blob([input.bytes as BlobPart], {
      type: input.mimeType ?? 'image/jpeg',
    })
    form.append('file', blob, 'image.jpg')
  } else if (input.url) {
    form.append('url', input.url)
  }

  return form
}

function extractWorkTitles(detections: AnimeTraceDetection[]): string[] {
  const seen = new Set<string>()
  const ordered = [
    ...detections.filter((d) => !d.notConfident),
    ...detections.filter((d) => d.notConfident),
  ]

  for (const detection of ordered) {
    for (const char of detection.characters.slice(0, 2)) {
      const work = char.work.trim()
      if (work) {
        seen.add(work)
      }
    }
  }

  return Array.from(seen)
}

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

        if (!response.ok) {
          if (response.status === 429 && (await hasQuotaStopCode(response))) {
            throw new NonRetryableAnimeTraceError(
              'AnimeTrace quota exhausted code 17737'
            )
          }
          if (response.status === 429 || response.status >= 500) {
            throw new Error(`AnimeTrace HTTP ${response.status}`)
          }
          throw new NonRetryableAnimeTraceError(
            `AnimeTrace HTTP ${response.status}`
          )
        }

        const json: unknown = await response.json()
        const parsed = animeTraceSearchResponseSchema.safeParse(json)
        if (!parsed.success) {
          throw new NonRetryableAnimeTraceError(
            'Invalid AnimeTrace response format'
          )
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
