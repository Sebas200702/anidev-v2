/**
 * "On repeat": what the user played most in the last weeks.
 *
 * @module domains/user/services/for-you/mixes/on-repeat
 */
import { filterPublicTracks } from '@music/repositories/for-you'
import {
  FOR_YOU_TRACK_LIMIT,
  ON_REPEAT_MIN_PLAYS,
} from '@user/services/for-you/constants'
import type { MixContext, RawMix } from '@user/services/for-you/types'

/** `on-repeat`: tracks with >= 2 plays in the window, most plays first. */
export const buildOnRepeat = async ({
  stats,
}: MixContext): Promise<RawMix[]> => {
  const ranked = stats
    .filter((stat) => stat.recent >= ON_REPEAT_MIN_PLAYS)
    .toSorted(
      (left, right) =>
        right.recent - left.recent ||
        right.lastPlayedAt.getTime() - left.lastPlayedAt.getTime() ||
        left.id - right.id
    )
    .map((stat) => stat.id)
  const trackIds = (await filterPublicTracks(ranked)).slice(
    0,
    FOR_YOU_TRACK_LIMIT
  )
  return [{ key: 'on-repeat', kind: 'on-repeat', trackIds }]
}
