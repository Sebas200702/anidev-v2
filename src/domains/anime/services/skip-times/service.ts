/**
 * Skip-time lookup (AniSkip) for an episode, matched to the real video length.
 *
 * @module anime/services/skip-times/service
 * @remarks
 * Fail-soft: any upstream error returns no segments (the player then shows no
 * skip button) and is never cached, so the next request retries.
 */
import { cacheGet, cacheSet, CacheKeyPrefix, CacheTtl } from '@lib/cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { logger } from '@utils/logger-util'
import { mapAniSkipSegments } from './aniskip-mapper'
import type { AniSkipResponse, SkipSegment } from './skip-times-types'

const ANISKIP_BASE_URL = 'https://api.aniskip.com/v2/skip-times'
const REQUEST_TIMEOUT_MS = 4000
const SKIP_TYPES = ['op', 'ed', 'mixed-op', 'mixed-ed', 'recap'] as const

const buildUrl = (
  malId: number,
  episodeNumber: number,
  durationSeconds: number
): string => {
  const params = new URLSearchParams()
  for (const type of SKIP_TYPES) params.append('types', type)
  params.set('episodeLength', String(Math.round(durationSeconds)))
  return `${ANISKIP_BASE_URL}/${malId}/${episodeNumber}?${params.toString()}`
}

export const skipTimesService = {
  /**
   * Skip segments for `malId`/`episodeNumber` matching a video of
   * `durationSeconds`. Cached per rounded duration.
   */
  async getSegments(
    malId: number,
    episodeNumber: number,
    durationSeconds: number
  ): Promise<SkipSegment[]> {
    const key = `${CacheKeyPrefix.SkipTimes}:v${CACHE_VERSIONS.skipTimes}:${malId}:${episodeNumber}:${Math.round(durationSeconds)}`
    const cached = await cacheGet<SkipSegment[]>(key)
    if (cached) return cached

    let response: AniSkipResponse
    try {
      const res = await fetch(buildUrl(malId, episodeNumber, durationSeconds), {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { accept: 'application/json' },
      })
      if (res.status === 404) {
        response = { found: false }
      } else if (!res.ok) {
        throw new Error(`AniSkip responded ${res.status}`)
      } else {
        response = (await res.json()) as AniSkipResponse
      }
    } catch (error) {
      logger.warn(
        { malId, episodeNumber, err: error },
        'AniSkip lookup failed; serving no skip segments'
      )
      return []
    }

    const segments = mapAniSkipSegments(response, durationSeconds)
    await cacheSet(key, segments, {
      ttlSeconds: segments.length > 0 ? CacheTtl.Long : CacheTtl.Medium,
    })
    return segments
  },
}
