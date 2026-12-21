/**
 * Session step of the crowd scene contribution (S29): decides what a browser
 * should sample and hands out the signed token.
 *
 * @module domains/search/services/scene-crowd/session
 */
import { env } from '@config/env'
import { redis } from '@lib/cache'
import { sceneCoverageRepository } from '@search/repositories/scene-coverage'
import { FPS_COARSE, FPS_FINE, flagKey } from './constants'
import { subtractRanges } from './ranges'
import { hashIp, issueToken } from './token'
import type { CrowdSession } from './types'
import type { SceneSessionBody } from '@search/schemas/scene-crowd-schema'

/** Feature switch: both the flag and the secret must be set. */
export const getCrowdSecret = (): string | null =>
  env.SCENE_CROWD_ENABLED && env.SCENE_CROWD_SECRET
    ? env.SCENE_CROWD_SECRET
    : null

/**
 * Creates a contribution session.
 *
 * @returns `token: null` (and no wanted ranges) when the feature is off, the
 * IP is flagged, or the episode is fully covered (already indexed by the
 * batch indexer, or crowd coverage spans the whole duration)
 */
export const createSession = async (
  body: SceneSessionBody,
  ip: string
): Promise<CrowdSession> => {
  const fps = body.device === 'coarse' ? FPS_COARSE : FPS_FINE
  const none: CrowdSession = { token: null, wanted: [], fps, expiresAt: null }
  const secret = getCrowdSecret()
  if (!secret) return none
  if (await redis.exists(flagKey(hashIp(ip, secret)))) return none
  const { animeId, episode, durationMs, sourceId } = body
  if (await sceneCoverageRepository.hasNonCrowdFrames(animeId, episode)) {
    return none
  }
  const covered = await sceneCoverageRepository.getCovered(animeId, episode)
  const wanted = subtractRanges({ startMs: 0, endMs: durationMs }, covered)
  if (wanted.length === 0) return none
  const { token, claims } = issueToken(
    { animeId, episode, sourceId, ip },
    secret
  )
  return { token, wanted, fps, expiresAt: claims.exp }
}
