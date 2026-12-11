/**
 * Taste signal read from a user's playlists: what they curate and like.
 *
 * @module domains/user/repositories/playlist/taste
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistLike } from '@db/schemas/playlist-like'
import { playlistTrack } from '@db/schemas/playlist-track'
import { and, desc, eq, ne } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

export const playlistTasteRepository = {
  /**
   * Music ids from the playlists the user owns plus the shared playlists they
   * liked (a liked playlist that turned private is ignored), newest first.
   *
   * @param limit - Most ids taken from each of the two sources
   * @returns Distinct ids, owned playlists first
   */
  async findTasteTrackIds(userId: string, limit: number): Promise<number[]> {
    try {
      const [owned, liked] = await Promise.all([
        db
          .select({ id: playlistTrack.musicId })
          .from(playlistTrack)
          .innerJoin(playlist, eq(playlist.id, playlistTrack.playlistId))
          .where(eq(playlist.userId, userId))
          .orderBy(desc(playlistTrack.addedAt), playlistTrack.musicId)
          .limit(limit),
        db
          .select({ id: playlistTrack.musicId })
          .from(playlistLike)
          .innerJoin(playlist, eq(playlist.id, playlistLike.playlistId))
          .innerJoin(playlistTrack, eq(playlistTrack.playlistId, playlist.id))
          .where(
            and(
              eq(playlistLike.userId, userId),
              ne(playlist.visibility, 'private')
            )
          )
          .orderBy(desc(playlistLike.createdAt), playlistTrack.position)
          .limit(limit),
      ])
      return [...new Set([...owned, ...liked].map((row) => row.id))]
    } catch (error) {
      throw dbError('[FIND_TASTE_TRACK_IDS]', { userId }, error)
    }
  },
}
