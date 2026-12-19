/**
 * Duplicating a playlist into a private user playlist.
 *
 * @module domains/user/repositories/playlist/duplicate
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { and, eq, inArray, or, sql } from 'drizzle-orm'
import { PLAYLIST_NAME_MAX_LENGTH } from '@user/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { lockUserPlaylists, SHARED_VISIBILITIES } from './helpers'
import type {
  DuplicateParams,
  DuplicateResult,
} from '@user/types/playlist-repository-types'

export const playlistDuplicateRepository = {
  /**
   * Copies a playlist into a new private playlist of `userId`, tracks in
   * order, in one transaction. The copy is independent afterwards; likes are
   * not copied.
   *
   * @remarks Allowed when the source is published or unlisted (user or system) or owned
   * by `userId`.
   */
  async duplicate({
    sourceId,
    userId,
    name,
    maxPlaylists,
    maxTracks,
  }: DuplicateParams): Promise<DuplicateResult> {
    return wrapDb('[DUPLICATE_PLAYLIST]', { sourceId, userId }, async () => {
      return await db.transaction(async (tx) => {
        await lockUserPlaylists(tx, userId)
        const [source] = await tx
          .select({
            name: playlist.name,
            description: playlist.description,
          })
          .from(playlist)
          .where(
            and(
              eq(playlist.id, sourceId),
              or(
                inArray(playlist.visibility, SHARED_VISIBILITIES),
                eq(playlist.userId, userId)
              )
            )
          )
          .limit(1)
        if (!source) return { status: 'unavailable' }
        const [owned] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(playlist)
          .where(eq(playlist.userId, userId))
        if ((owned?.total ?? 0) >= maxPlaylists) return { status: 'limit' }
        const [created] = await tx
          .insert(playlist)
          .values({
            userId,
            ownerKind: 'user',
            name: (name ?? source.name).slice(0, PLAYLIST_NAME_MAX_LENGTH),
            description: source.description,
            visibility: 'private',
            sourcePlaylistId: sourceId,
          })
          .returning({ id: playlist.id })
        const id = (created as { id: number }).id
        await tx.execute(
          sql`INSERT INTO playlist_track (playlist_id, music_id, position) SELECT ${id}, music_id, (row_number() OVER (ORDER BY position, music_id) - 1)::int FROM playlist_track WHERE playlist_id = ${sourceId} ORDER BY position, music_id LIMIT ${maxTracks}`
        )
        return { status: 'created', id }
      })
    })
  },
}
