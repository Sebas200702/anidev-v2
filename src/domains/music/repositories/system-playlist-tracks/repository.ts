/**
 * @module domains/music/repositories/system-playlist-tracks/repository
 * @remarks Read-only catalog queries that feed the system playlist generators.
 * Only playable, non-adult tracks are returned, in a deterministic order
 * (signal first, `music.id` last) so reruns do not churn.
 */
import { findTopArtists, findTracksByArtist } from './artists'
import { findTopGenres, findTracksByGenre } from './genres'
import { findPopularTracks } from './popular'
import { findRecentSeasons, findTracksBySeason } from './seasons'

export const systemPlaylistTracksRepository = {
  findRecentSeasons,
  findTracksBySeason,
  findTopGenres,
  findTracksByGenre,
  findTopArtists,
  findTracksByArtist,
  findPopularTracks,
}
