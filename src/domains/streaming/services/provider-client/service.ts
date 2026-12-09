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
 * timeouts return `false` cleanly so episode detail responses never crash.
 */
import { env } from '@config/env'

export interface ResolveEpisodeRequest {
  malId: number
  episodeNumber: number
  episodeId: number
  forceRefresh?: boolean
}

const DEFAULT_RESOLVE_TIMEOUT_MS = 12_000

const inFlight = new Map<string, Promise<boolean>>()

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
   * @returns `true` only when the remote service answered 2xx with `{ resolved: true }`
   */
  async requestEpisodeResolve(input: ResolveEpisodeRequest): Promise<boolean> {
    const baseUrl = env.PROVIDER_SERVICE_URL
    if (!baseUrl) return false

    const key = `${input.malId}:${input.episodeNumber}`
    const existing = inFlight.get(key)
    if (existing) return existing

    const url = `${baseUrl.replace(/\/$/, '')}/v1/resolve`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (env.PROVIDER_SERVICE_SECRET) {
      headers.Authorization = `Bearer ${env.PROVIDER_SERVICE_SECRET}`
    }

    const requestPromise = (async (): Promise<boolean> => {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            malId: input.malId,
            episodeNumber: input.episodeNumber,
            episodeId: input.episodeId,
            forceRefresh: Boolean(input.forceRefresh),
          }),
          signal: AbortSignal.timeout(
            env.PROVIDER_SERVICE_TIMEOUT_MS ?? DEFAULT_RESOLVE_TIMEOUT_MS
          ),
        })
        if (!response.ok) return false
        const payload = (await response.json()) as { resolved?: unknown }
        return payload?.resolved === true
      } catch {
        return false
      }
    })().finally(() => {
      inFlight.delete(key)
    })

    inFlight.set(key, requestPromise)
    return requestPromise
  },
}
