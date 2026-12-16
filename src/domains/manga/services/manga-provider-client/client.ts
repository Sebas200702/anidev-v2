/**
 * Client for the scraper's manga endpoints.
 *
 * @module domains/manga/services/manga-provider-client/client
 * @remarks
 * Authenticates with the same Bearer `PROVIDER_SERVICE_SECRET` as the
 * streaming and music clients. Never throws: a disabled config, a network
 * failure, a non-2xx answer or a timeout becomes a neutral result, so manga
 * pages never crash and the reader stays silent (no error UI).
 */
import { env } from '@config/env'
import type {
  ResolveChaptersRequest,
  ResolveChaptersResult,
  ResolvePagesRequest,
  ResolvePagesResult,
} from './types'

const DEFAULT_TIMEOUT_MS = 12_000
const FAILED_CHAPTERS: ResolveChaptersResult = {
  resolved: false,
  complete: true,
}
const FAILED_PAGES: ResolvePagesResult = { status: 'failed' }

/** Posts JSON to a scraper path; `undefined` on any failure. */
const postJson = async (
  path: string,
  body: unknown
): Promise<Record<string, unknown> | undefined> => {
  const baseUrl = env.PROVIDER_SERVICE_URL
  if (!baseUrl) return undefined
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (env.PROVIDER_SERVICE_SECRET) {
    headers.Authorization = `Bearer ${env.PROVIDER_SERVICE_SECRET}`
  }
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(
        env.PROVIDER_SERVICE_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS
      ),
    })
    if (!response.ok) return undefined
    return (await response.json()) as Record<string, unknown>
  } catch {
    return undefined
  }
}

const toStringRecord = (value: unknown): Record<string, string> => {
  if (value === null || typeof value !== 'object') return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  )
}

export const mangaProviderClient = {
  /**
   * Requests an on-demand chapter-list resolution for one manga.
   *
   * @remarks Always asks for `mode: 'first'`; `complete: false` means slower
   * providers still run (a missing `complete` counts as `true`).
   */
  async requestChaptersResolve(
    input: ResolveChaptersRequest
  ): Promise<ResolveChaptersResult> {
    const payload = await postJson('/v1/resolve-manga', {
      ...input,
      forceRefresh: Boolean(input.forceRefresh),
      mode: 'first',
    })
    if (!payload) return FAILED_CHAPTERS
    const languages = Array.isArray(payload.languages)
      ? payload.languages.filter(
          (code): code is string => typeof code === 'string'
        )
      : undefined
    return {
      resolved: payload.resolved === true,
      complete: payload.complete !== false,
      ...(languages ? { languages } : {}),
    }
  },

  /** Resolves the page image URLs of one chapter source. */
  async requestPages(input: ResolvePagesRequest): Promise<ResolvePagesResult> {
    const payload = await postJson('/v1/resolve-manga-pages', input)
    if (payload?.resolved !== true) return FAILED_PAGES
    const pages = Array.isArray(payload.pages)
      ? payload.pages
          .map((page) => (page as { url?: unknown })?.url)
          .filter((url): url is string => typeof url === 'string')
      : []
    if (pages.length === 0) return FAILED_PAGES
    return { status: 'ok', pages, headers: toStringRecord(payload.headers) }
  },
}
