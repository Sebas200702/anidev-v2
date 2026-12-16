/**
 * @module domains/user/services/system-playlists/service
 * @remarks Runs every generator and upserts the results through
 * `playlistRepository.upsertSystemPlaylist` (idempotent: same key, same
 * tracks, likes kept). Playlists that fall below the minimum track count are
 * skipped, never written. Keys that stop being generated (an artist that left
 * the top list) are left untouched, not deleted.
 */
import { mapSequentially } from '@utils/sequential'
import { playlistRepository } from '@user/repositories/playlist'
import { generateArtistPlaylists } from './artist'
import {
  MIN_SYSTEM_PLAYLIST_TRACKS,
  SYSTEM_PLAYLIST_TRACK_LIMIT,
} from './constants'
import { generateGenrePlaylists } from './genre'
import { generatePopularPlaylists } from './popular'
import { generateSeasonPlaylists } from './season'
import type { GenerationResult, PlaylistGenerator } from './types'

const GENERATORS: PlaylistGenerator[] = [
  generateSeasonPlaylists,
  generateGenrePlaylists,
  generateArtistPlaylists,
  generatePopularPlaylists,
]

export const systemPlaylistService = {
  /**
   * Generates and upserts every system playlist.
   *
   * @returns How many playlists were written and how many were skipped
   * @throws {InfraError} On database failure
   */
  async generateAll(): Promise<GenerationResult> {
    // Generators only read; run them together, keep their order.
    const batches = await Promise.all(GENERATORS.map((generate) => generate()))
    const inputs = batches.flat().map((generated) => ({
      ...generated,
      musicIds: generated.musicIds.slice(0, SYSTEM_PLAYLIST_TRACK_LIMIT),
    }))
    const eligible = inputs.filter(
      ({ musicIds }) => musicIds.length >= MIN_SYSTEM_PLAYLIST_TRACKS
    )
    // Sequential on purpose: each upsert is its own transaction, so
    // parallel writes would grab one pool connection per playlist.
    await mapSequentially(eligible, (input) =>
      playlistRepository.upsertSystemPlaylist(input)
    )
    const result: GenerationResult = {
      upserted: eligible.length,
      skipped: inputs.length - eligible.length,
    }
    return result
  },
}
