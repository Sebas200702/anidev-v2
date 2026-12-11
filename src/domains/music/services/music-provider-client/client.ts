/**
 * Client for the scraper's music endpoints (`/v1/resolve-*`).
 *
 * @module domains/music/services/music-provider-client/client
 * @remarks
 * Generic over the endpoint path so sources, lyrics and previews share it.
 * Authenticates with the same Bearer `PROVIDER_SERVICE_SECRET` as the
 * streaming client. Never throws: every failure becomes a result status.
 */
import { env } from '@config/env'
import type { MusicProviderResult } from './types'

const DEFAULT_TIMEOUT_MS = 12_000

export const musicProviderClient = {
  /**
   * Posts `{ musicId }` to a scraper music endpoint.
   *
   * @param path - Endpoint path, e.g. `/v1/resolve-music`
   * @param musicId - Internal music identifier
   * @returns `ok` with the parsed JSON, `not-found` on 404, `disabled` when
   * no service URL is configured, `failed` on any other failure
   */
  async post<T>(
    path: string,
    musicId: number
  ): Promise<MusicProviderResult<T>> {
    const baseUrl = env.PROVIDER_SERVICE_URL
    if (!baseUrl) return { status: 'disabled' }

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
        body: JSON.stringify({ musicId }),
        signal: AbortSignal.timeout(
          env.PROVIDER_SERVICE_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS
        ),
      })
      if (response.status === 404) return { status: 'not-found' }
      if (!response.ok) return { status: 'failed' }
      return { status: 'ok', data: (await response.json()) as T }
    } catch {
      return { status: 'failed' }
    }
  },
}
