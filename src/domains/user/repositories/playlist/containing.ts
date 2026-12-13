/**
 * Published playlists that hold a given song.
 *
 * @module domains/user/repositories/playlist/containing
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { and, desc, eq } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { summaryColumns } from './helpers'
import type { PlaylistSummaryRow } from './types'

export const playlistContainingRepository = {
  /**
   * Published playlists with `musicId` among their tracks, most liked first.
   *
   * @remarks Private and unlisted playlists never appear: the song page is
   * public, so listing them would leak who saved what.
   * @param limit - Most playlists returned
   * @throws {InfraError} On database failure (`[FIND_PUBLISHED_CONTAINING]`)
   */
  async findPublishedContaining(
    musicId: number,
    limit: number
  ): Promise<PlaylistSummaryRow[]> {
    try {
      return await db
        .select(summaryColumns)
        .from(playlist)
        .innerJoin(playlistTrack, eq(playlistTrack.playlistId, playlist.id))
        .where(
          and(
            eq(playlistTrack.musicId, musicId),
            eq(playlist.visibility, 'published')
          )
        )
        .orderBy(desc(playlist.likeCount), desc(playlist.id))
        .limit(limit)
    } catch (error) {
      throw dbError('[FIND_PUBLISHED_CONTAINING]', { musicId }, error)
    }
  },
}
