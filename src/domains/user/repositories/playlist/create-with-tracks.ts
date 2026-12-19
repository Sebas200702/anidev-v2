/**
 * Creating a playlist together with its tracks in one transaction.
 *
 * @module domains/user/repositories/playlist/create-with-tracks
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { eq, sql } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'
import { lockUserPlaylists } from './helpers'
import type {
  CreateResult,
  CreateWithTracksParams,
  PlaylistRow,
} from '@user/types/playlist-repository-types'

export const playlistCreateWithTracksRepository = {
  /**
   * Creates a private playlist holding `musicIds` (deduplicated, first
   * `maxTracks`, positions `0..n-1`) unless the user already owns
   * `maxPlaylists`. One transaction under the per-user lock: the playlist is
   * never visible without its tracks.
   */
  async createWithTracks({
    userId,
    name,
    musicIds,
    maxPlaylists,
    maxTracks,
  }: CreateWithTracksParams): Promise<CreateResult> {
    return wrapDb('[CREATE_PLAYLIST_WITH_TRACKS]', { userId }, async () => {
      return await db.transaction(async (tx) => {
        await lockUserPlaylists(tx, userId)
        const [owned] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(playlist)
          .where(eq(playlist.userId, userId))
        if ((owned?.total ?? 0) >= maxPlaylists) return { status: 'limit' }
        const [row] = await tx
          .insert(playlist)
          .values({ userId, name })
          .returning()
        const ids = [...new Set(musicIds)].slice(0, maxTracks)
        if (ids.length > 0)
          await tx.insert(playlistTrack).values(
            ids.map((musicId, position) => ({
              playlistId: (row as { id: number }).id,
              musicId,
              position,
            }))
          )
        return { status: 'created', row: row as PlaylistRow }
      })
    })
  },
}
