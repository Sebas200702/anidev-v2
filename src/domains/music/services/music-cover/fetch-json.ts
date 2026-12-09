/**
 * JSON GET used by the song cover lookup.
 *
 * @module domains/music/services/music-cover/fetch-json
 */
import { COVER_LOOKUP_TIMEOUT_MS } from '@music/constants'
import { fetchFollowingSafeRedirects } from '@media/services/media-fetch/redirects'
import { logger } from '@utils/logger-util'

/**
 * Fetches a public JSON endpoint, never throwing.
 *
 * @remarks Goes through the SSRF-safe redirect follower with a
 * {@link COVER_LOOKUP_TIMEOUT_MS} timeout. A failed, slow or non-JSON answer
 * is logged and yields `undefined`, so the lookup moves to its next source.
 *
 * @param url - Endpoint to read
 * @returns The parsed body, or `undefined` when it could not be read
 */
export const fetchJson = async (url: string): Promise<unknown> => {
  try {
    const response = await fetchFollowingSafeRedirects(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(COVER_LOOKUP_TIMEOUT_MS),
    })
    if (!response.ok) return undefined
    return await response.json()
  } catch (error) {
    logger.warn({ url, error }, '[MUSIC_COVER] lookup failed')
    return undefined
  }
}
