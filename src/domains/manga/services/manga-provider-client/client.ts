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
import { postProvider } from '@shared/http/provider-post'
import type {
  ResolveChaptersRequest,
  ResolveChaptersResult,
  ResolvePagesRequest,
  ResolvePagesResult,
} from './types'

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
  const result = await postProvider<Record<string, unknown>>(path, body)
  return result.status === 'ok' ? result.data : undefined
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

  /** Resolves the page image URLs or prose paragraphs of one chapter source. */
  async requestPages(input: ResolvePagesRequest): Promise<ResolvePagesResult> {
    const payload = await postJson('/v1/resolve-manga-pages', input)
    if (payload?.resolved !== true) return FAILED_PAGES
    const format = payload.format === 'text' ? 'text' : undefined
    const text = Array.isArray(payload.text)
      ? payload.text.filter(
          (entry): entry is string => typeof entry === 'string'
        )
      : []
    const pages = Array.isArray(payload.pages)
      ? payload.pages
          .map((page) => (page as { url?: unknown })?.url)
          .filter((url): url is string => typeof url === 'string')
      : []
    if (pages.length === 0 && text.length === 0) return FAILED_PAGES
    if (text.length > 0 || format === 'text') {
      return {
        status: 'ok',
        format: 'text',
        pages: [],
        text,
        headers: {},
      }
    }
    return { status: 'ok', pages, headers: toStringRecord(payload.headers) }
  },
}
