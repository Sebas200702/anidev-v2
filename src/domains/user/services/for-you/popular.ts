/**
 * The fallback mix for users without usable history.
 *
 * @module domains/user/services/for-you/popular
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import { FOR_YOU_RECENT_PLAY_DAYS, FOR_YOU_TRACK_LIMIT } from './constants'
import { DAY_MS } from './context'
import type { MixContext, RawMix } from './types'

/** `popular`: the popular list minus what was played in the last 14 days. */
export const buildPopular = async ({
  stats,
  now,
}: MixContext): Promise<RawMix> => {
  const cutoff = now.getTime() - FOR_YOU_RECENT_PLAY_DAYS * DAY_MS
  const recent = new Set(
    stats.filter((s) => s.lastPlayedAt.getTime() >= cutoff).map((s) => s.id)
  )
  const popular = await catalog.findPopularTracks(
    FOR_YOU_TRACK_LIMIT + recent.size
  )
  return {
    key: 'popular',
    kind: 'popular',
    trackIds: popular
      .filter((id) => !recent.has(id))
      .slice(0, FOR_YOU_TRACK_LIMIT),
  }
}
