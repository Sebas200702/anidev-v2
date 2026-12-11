/**
 * Genre generator: the best OP/ED of the biggest genres.
 *
 * @module domains/user/services/system-playlists/genre
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  GENRE_PLAYLIST_COUNT,
  SYSTEM_PLAYLIST_TRACK_LIMIT,
  genreGeneratorKey,
} from './constants'
import { slugify } from './slug'
import type { PlaylistGenerator } from './types'

export const generateGenrePlaylists: PlaylistGenerator = async () => {
  const genres = await catalog.findTopGenres(GENRE_PLAYLIST_COUNT)
  return Promise.all(
    genres.map(async ({ id, name }) => ({
      generatorKey: genreGeneratorKey(slugify(name)),
      name: `${name} anime songs`,
      description: `Top openings and endings from ${name} anime.`,
      musicIds: await catalog.findTracksByGenre(
        id,
        SYSTEM_PLAYLIST_TRACK_LIMIT
      ),
    }))
  )
}
