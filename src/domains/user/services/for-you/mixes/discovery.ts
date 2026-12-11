/**
 * "Discovery": tracks the user never played, from what they like.
 *
 * @module domains/user/services/for-you/mixes/discovery
 */
import { FOR_YOU_TRACK_LIMIT } from '../constants'
import { rankByTaste } from '../rank'
import type { MixContext, RawMix } from '../types'

/** `discovery`: taste-ranked candidates minus everything ever played. */
export const buildDiscovery = async ({
  profile,
  playedAll,
}: MixContext): Promise<RawMix[]> => {
  const ranked = await rankByTaste(profile, playedAll)
  return [
    {
      key: 'discovery',
      kind: 'discovery',
      trackIds: ranked.slice(0, FOR_YOU_TRACK_LIMIT),
    },
  ]
}
