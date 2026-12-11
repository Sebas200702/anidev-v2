/**
 * Popular generator: the global top.
 *
 * @module domains/user/services/system-playlists/popular
 * @remarks Ranking lives in `findPopularTracks` (play counts, with an anime-followers
 * fallback); this unit does not change when the signal does.
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  POPULAR_GENERATOR_KEY,
  POPULAR_PLAYLIST_DESCRIPTION,
  POPULAR_PLAYLIST_NAME,
  SYSTEM_PLAYLIST_TRACK_LIMIT,
} from './constants'
import type { PlaylistGenerator } from './types'

export const generatePopularPlaylists: PlaylistGenerator = async () => [
  {
    generatorKey: POPULAR_GENERATOR_KEY,
    name: POPULAR_PLAYLIST_NAME,
    description: POPULAR_PLAYLIST_DESCRIPTION,
    musicIds: await catalog.findPopularTracks(SYSTEM_PLAYLIST_TRACK_LIMIT),
  },
]
