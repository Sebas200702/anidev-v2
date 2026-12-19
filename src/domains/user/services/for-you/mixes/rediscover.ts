/**
 * "Rediscover": old favourites the user stopped playing.
 *
 * @module domains/user/services/for-you/mixes/rediscover
 */
import { filterPublicTracks } from '@music/repositories/for-you'
import {
  FOR_YOU_TRACK_LIMIT,
  REDISCOVER_MIN_PLAYS,
  REDISCOVER_QUIET_DAYS,
} from '@user/services/for-you/constants'
import type { MixContext, RawMix } from '@user/services/for-you/types'

const DAY_MS = 24 * 60 * 60 * 1000

/** `rediscover`: >= 3 plays ever, none in the last 30 days, most played first. */
export const buildRediscover = async ({
  stats,
  now,
}: MixContext): Promise<RawMix[]> => {
  const cutoff = now.getTime() - REDISCOVER_QUIET_DAYS * DAY_MS
  const ranked = stats
    .filter(
      (stat) =>
        stat.total >= REDISCOVER_MIN_PLAYS &&
        stat.lastPlayedAt.getTime() < cutoff
    )
    .toSorted(
      (left, right) =>
        right.total - left.total ||
        right.lastPlayedAt.getTime() - left.lastPlayedAt.getTime() ||
        left.id - right.id
    )
    .map((stat) => stat.id)
  const trackIds = (await filterPublicTracks(ranked)).slice(
    0,
    FOR_YOU_TRACK_LIMIT
  )
  return [{ key: 'rediscover', kind: 'rediscover', trackIds }]
}
