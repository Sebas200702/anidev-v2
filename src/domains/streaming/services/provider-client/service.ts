/**
 * On-demand episode source resolver client (lazy-refresh).
 *
 * @module domains/streaming/services/provider-client/service
 * @remarks
 * Talks to the optional `PROVIDER_SERVICE_URL` worker (`POST /v1/resolve`)
 * when an episode has no playable sources or the caller requests a forced
 * refresh (`?refresh=1`). Concurrent requests for the same episode coalesce
 * via an in-flight singleflight map keyed by `${malId}:${episodeNumber}`.
 * Never throws: disabled config, network failures, non-2xx responses, and
 * timeouts return `{ resolved: false, complete: true }` cleanly so episode detail responses never crash.
 * Each failure (and a complete-but-empty answer) is logged at `warn` with
 * `{ malId, episodeNumber, mode, reason }` — never the secret or the payload —
 * so a dead scraper tunnel is visible instead of silent.
 */
import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import {
  parseScrapedSources,
  parseScrapedSubtitles,
  type ScrapedSource,
  type ScrapedSubtitle,
} from '../../schemas/provider-resolve'

export interface ResolveEpisodeRequest {
  malId: number
  episodeNumber: number
  episodeId: number
  forceRefresh?: boolean
  /** `first` (default) answers fast with the first providers; `all` waits for every provider. */
  mode?: 'first' | 'all'
}

/** Outcome of one resolve request; never an error. */
export interface ResolveEpisodeResult {
  /** The service promoted at least one source. */
  resolved: boolean
  /** `false` while slower providers still run in the background. */
  complete: boolean
  /** Sources gathered so far (cumulative snapshot), already validated. */
  sources: ScrapedSource[]
  /** Subtitle tracks gathered so far, already validated. */
  subtitles: ScrapedSubtitle[]
}

const DEFAULT_RESOLVE_TIMEOUT_MS = 12_000

const FAILED_RESOLVE: ResolveEpisodeResult = {
  resolved: false,
  complete: true,
  sources: [],
  subtitles: [],
}

type ResolveFailureReason = 'timeout' | 'network' | 'empty' | `http_${number}`

const warnResolve = (
  fields: { malId: number; episodeNumber: number; mode: string },
  reason: ResolveFailureReason
): void => {
  logger.warn({ ...fields, reason }, 'Provider resolve failed')
}

const inFlight = new Map<string, Promise<ResolveEpisodeResult>>()

/**
 * Clears the in-flight singleflight map (intended for unit tests).
 */
export const resetProviderClientInFlight = (): void => {
  inFlight.clear()
}

export const providerClient = {
  /**
   * Requests an on-demand source resolution for one episode.
   *
   * @param input - Episode coordinates and optional `forceRefresh` flag
   * @returns `resolved: true` only when the remote service answered 2xx with
   * `{ resolved: true }`, plus the validated `sources`/`subtitles` it carried. The request asks for `mode: 'first'`, so
   * `complete: false` means other providers are still resolving; a missing
   * `complete` (older scraper) counts as `true`.
   */
  async requestEpisodeResolve(
    input: ResolveEpisodeRequest
  ): Promise<ResolveEpisodeResult> {
    const baseUrl = env.PROVIDER_SERVICE_URL
    if (!baseUrl) return FAILED_RESOLVE

    const mode = input.mode ?? 'first'
    const key = `${input.malId}:${input.episodeNumber}:${mode}`
    const existing = inFlight.get(key)
    if (existing) return existing

    const url = `${baseUrl.replace(/\/$/, '')}/v1/resolve`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (env.PROVIDER_SERVICE_SECRET) {
      headers.Authorization = `Bearer ${env.PROVIDER_SERVICE_SECRET}`
    }

    const logFields = {
      malId: input.malId,
      episodeNumber: input.episodeNumber,
      mode,
    }
    const requestPromise = (async (): Promise<ResolveEpisodeResult> => {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            malId: input.malId,
            episodeNumber: input.episodeNumber,
            episodeId: input.episodeId,
            forceRefresh: Boolean(input.forceRefresh),
            mode,
          }),
          signal: AbortSignal.timeout(
            env.PROVIDER_SERVICE_TIMEOUT_MS ?? DEFAULT_RESOLVE_TIMEOUT_MS
          ),
        })
        if (!response.ok) {
          warnResolve(logFields, `http_${response.status}`)
          return FAILED_RESOLVE
        }
        const payload = (await response.json()) as {
          resolved?: unknown
          complete?: unknown
          sources?: unknown
          subtitles?: unknown
        }
        const result = {
          resolved: payload?.resolved === true,
          complete: payload?.complete !== false,
          sources: parseScrapedSources(payload?.sources),
          subtitles: parseScrapedSubtitles(payload?.subtitles),
        }
        if (result.complete && !result.sources.length) {
          warnResolve(logFields, 'empty')
        }
        return result
      } catch (error) {
        const isTimeout =
          error instanceof Error &&
          (error.name === 'TimeoutError' || error.name === 'AbortError')
        warnResolve(logFields, isTimeout ? 'timeout' : 'network')
        return FAILED_RESOLVE
      }
    })().finally(() => {
      inFlight.delete(key)
    })

    inFlight.set(key, requestPromise)
    return requestPromise
  },
}
