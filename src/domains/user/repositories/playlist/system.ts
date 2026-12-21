/**
 * System (generated) playlists.
 *
 * @module domains/user/repositories/playlist/system
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { eq } from 'drizzle-orm'
import { MAX_TRACKS_PER_PLAYLIST } from '@user/constants'
import { wrapDb } from '@shared/errors/db-errors'
import type { SystemPlaylistInput } from '@user/types/playlist-repository-types'

export const playlistSystemRepository = {
  /**
   * Creates or updates a system playlist by `generatorKey` and replaces its
   * tracks (positions `0..n-1`) in one transaction. Idempotent: the same input
   * twice leaves the same state. Always published, never owned by a user.
   *
   * @returns Playlist id and the number of tracks stored (capped at
   * {@link MAX_TRACKS_PER_PLAYLIST}, duplicates dropped)
   */
  async upsertSystemPlaylist(
    input: SystemPlaylistInput
  ): Promise<{ id: number; trackCount: number }> {
    const musicIds = [...new Set(input.musicIds)].slice(
      0,
      MAX_TRACKS_PER_PLAYLIST
    )
    return wrapDb(
      '[UPSERT_SYSTEM_PLAYLIST]',
      { generatorKey: input.generatorKey },
      async () => {
        return await db.transaction(async (tx) => {
          const now = new Date()
          const [row] = await tx
            .insert(playlist)
            .values({
              userId: null,
              ownerKind: 'system',
              generatorKey: input.generatorKey,
              name: input.name,
              description: input.description ?? null,
              visibility: 'published',
              publishedAt: now,
            })
            .onConflictDoUpdate({
              target: playlist.generatorKey,
              set: {
                name: input.name,
                description: input.description ?? null,
                updatedAt: now,
              },
            })
            .returning({ id: playlist.id })
          const id = (row as { id: number }).id
          await tx.delete(playlistTrack).where(eq(playlistTrack.playlistId, id))
          if (musicIds.length > 0)
            await tx.insert(playlistTrack).values(
              musicIds.map((musicId, position) => ({
                playlistId: id,
                musicId,
                position,
              }))
            )
          return { id, trackCount: musicIds.length }
        })
      }
    )
  },
}
