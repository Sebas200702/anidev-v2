/**
 * Loads what the mix builders read, once per computation.
 *
 * @module domains/user/services/for-you/context
 */
import { findTasteProfile } from '@music/repositories/for-you'
import { musicPlayRepository } from '@music/repositories/music-play'
import { playlistTasteRepository } from '@user/repositories/playlist'
import {
  FOR_YOU_SEED_PLAY_LIMIT,
  FOR_YOU_SEED_PLAYLIST_LIMIT,
  FOR_YOU_SEED_WINDOW_DAYS,
  FOR_YOU_STATS_LIMIT,
  ON_REPEAT_WINDOW_DAYS,
  TASTE_SEED_CANDIDATES,
} from './constants'
import type { MixContext } from './types'

export const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Play stats, the taste profile (top artists, anime and genres across recent
 * plays plus the user's playlists) and the set of every played track.
 */
export const loadContext = async (userId: string): Promise<MixContext> => {
  const now = new Date()
  const [stats, playlistTracks] = await Promise.all([
    musicPlayRepository.findPlayStatsByUser(
      userId,
      new Date(now.getTime() - ON_REPEAT_WINDOW_DAYS * DAY_MS),
      FOR_YOU_STATS_LIMIT
    ),
    playlistTasteRepository.findTasteTrackIds(
      userId,
      FOR_YOU_SEED_PLAYLIST_LIMIT
    ),
  ])
  const seedCutoff = now.getTime() - FOR_YOU_SEED_WINDOW_DAYS * DAY_MS
  const played = stats
    .filter((stat) => stat.lastPlayedAt.getTime() >= seedCutoff)
    .slice(0, FOR_YOU_SEED_PLAY_LIMIT)
    .map((stat) => stat.id)
  const seeds = [...new Set([...played, ...playlistTracks])]
  const profile = await findTasteProfile(seeds, TASTE_SEED_CANDIDATES)
  return {
    now,
    stats,
    playedAll: new Set(stats.map((stat) => stat.id)),
    profile,
  }
}
