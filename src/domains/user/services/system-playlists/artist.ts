/**
 * Artist generator: artists with many playable tracks.
 *
 * @module domains/user/services/system-playlists/artist
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  ARTIST_MIN_TRACKS,
  ARTIST_PLAYLIST_COUNT,
  SYSTEM_PLAYLIST_TRACK_LIMIT,
  artistGeneratorKey,
} from './constants'
import type { PlaylistGenerator } from './types'

export const generateArtistPlaylists: PlaylistGenerator = async () => {
  const artists = await catalog.findTopArtists(
    ARTIST_PLAYLIST_COUNT,
    ARTIST_MIN_TRACKS
  )
  return Promise.all(
    artists.map(async ({ id, name }) => ({
      generatorKey: artistGeneratorKey(id),
      name: `Best of ${name}`,
      description: `Anime openings and endings by ${name}.`,
      musicIds: await catalog.findTracksByArtist(
        id,
        SYSTEM_PLAYLIST_TRACK_LIMIT
      ),
    }))
  )
}
