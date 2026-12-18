/**
 * Client for the scraper's music endpoints (`/v1/resolve-*`).
 *
 * @module domains/music/services/music-provider-client/client
 * @remarks
 * Generic over the endpoint path so sources, lyrics and previews share it.
 * Authenticates with the same Bearer `PROVIDER_SERVICE_SECRET` as the
 * streaming client. Never throws: every failure becomes a result status.
 */
import { postProvider } from '@shared/http/provider-post'
import type { MusicProviderResult } from './types'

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
    const result = await postProvider<T>(path, { musicId })
    return result.status === 'failed' ? { status: 'failed' } : result
  },
}
