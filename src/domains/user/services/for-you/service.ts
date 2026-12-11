/**
 * "For you": a per-user recommendation computed on request.
 *
 * @module domains/user/services/for-you/service
 * @remarks
 * Never stored (system playlists have no user). Taste seeds are the user's
 * recent plays plus the tracks of the playlists they own or liked; the top
 * artists, anime and genres of those seeds are expanded into candidates,
 * minus what they played in the last {@link FOR_YOU_RECENT_PLAY_DAYS} days.
 * No history (or no candidates) falls back to the popular list. The result is
 * cached per user for {@link FOR_YOU_CACHE_TTL_SECONDS}.
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { musicPlayRepository } from '@music/repositories/music-play'
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import { playlistTasteRepository } from '@user/repositories/playlist'
import { loadTrackCards } from '../playlist/helpers'
import {
  FOR_YOU_CACHE_PREFIX,
  FOR_YOU_CACHE_TTL_SECONDS,
  FOR_YOU_RECENT_PLAY_DAYS,
  FOR_YOU_RECENT_PLAY_LIMIT,
  FOR_YOU_SEED_PLAY_LIMIT,
  FOR_YOU_SEED_PLAYLIST_LIMIT,
  FOR_YOU_SEED_WINDOW_DAYS,
  FOR_YOU_TRACK_LIMIT,
} from './constants'
import { rankByTaste } from './rank'
import type { ForYou } from './types'

const DAY_MS = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS)

const compute = async (userId: string): Promise<ForYou> => {
  const [played, recent, playlistTracks] = await Promise.all([
    musicPlayRepository.findPlayedByUser(
      userId,
      daysAgo(FOR_YOU_SEED_WINDOW_DAYS),
      FOR_YOU_SEED_PLAY_LIMIT
    ),
    musicPlayRepository.findPlayedByUser(
      userId,
      daysAgo(FOR_YOU_RECENT_PLAY_DAYS),
      FOR_YOU_RECENT_PLAY_LIMIT
    ),
    playlistTasteRepository.findTasteTrackIds(
      userId,
      FOR_YOU_SEED_PLAYLIST_LIMIT
    ),
  ])
  const excluded = new Set(recent)
  const seeds = [...new Set([...played, ...playlistTracks])]
  const ranked = seeds.length ? await rankByTaste(seeds, excluded) : []
  if (ranked.length > 0) {
    const ids = ranked.slice(0, FOR_YOU_TRACK_LIMIT)
    return { source: 'personalized', tracks: await loadTrackCards(ids) }
  }
  const popular = await catalog.findPopularTracks(
    FOR_YOU_TRACK_LIMIT + excluded.size
  )
  const ids = popular
    .filter((id) => !excluded.has(id))
    .slice(0, FOR_YOU_TRACK_LIMIT)
  return { source: 'popular', tracks: await loadTrackCards(ids) }
}

export const forYouService = {
  /**
   * Recommended tracks for `userId`, as music cards in rank order.
   *
   * @throws {InfraError} On database failure
   */
  async get(userId: string): Promise<ForYou> {
    const key = `${FOR_YOU_CACHE_PREFIX}:${userId}`
    const cached = await cacheGet<ForYou>(key)
    if (cached) return cached
    const result = await compute(userId)
    await cacheSet(key, result, { ttlSeconds: FOR_YOU_CACHE_TTL_SECONDS })
    return result
  },
}
