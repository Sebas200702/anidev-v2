/**
 * Playlist detail assembly shared by the owner and public reads.
 *
 * @module domains/user/services/playlist/detail
 */
import { mapPlaylist } from '@user/mappers/playlist'
import {
  playlistRepository,
  type PlaylistSummaryRow,
} from '@user/repositories/playlist'
import { loadTrackCards } from './helpers'

/** Playlist payload plus its tracks as music cards, in playback order. */
export const withTracks = async (row: PlaylistSummaryRow) => {
  const tracks = await playlistRepository.listTracks(row.id)
  const cards = await loadTrackCards(tracks.map((track) => track.musicId))
  return { ...mapPlaylist(row), tracks: cards }
}
