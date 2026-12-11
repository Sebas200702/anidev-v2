/**
 * Likes on shared playlists; counter and row change in one transaction.
 *
 * @module domains/user/repositories/playlist/likes
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistLike } from '@db/schemas/playlist-like'
import { and, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import type { LikeResult } from './types'

export const playlistLikesRepository = {
  /**
   * Records a like and bumps `like_count` in one transaction.
   *
   * @remarks Idempotent (a second like is `unchanged`); only published and unlisted
   * playlists accept likes. The playlist row lock serializes the counter.
   */
  async like(playlistId: number, userId: string): Promise<LikeResult> {
    try {
      return await db.transaction(async (tx) => {
        const [target] = await tx
          .select({
            visibility: playlist.visibility,
            likeCount: playlist.likeCount,
          })
          .from(playlist)
          .where(eq(playlist.id, playlistId))
          .for('update')
        if (!target || target.visibility === 'private')
          return { status: 'unavailable' }
        const inserted = await tx
          .insert(playlistLike)
          .values({ playlistId, userId })
          .onConflictDoNothing()
          .returning({ userId: playlistLike.userId })
        if (!inserted[0])
          return { status: 'unchanged', likeCount: target.likeCount }
        const [updated] = await tx
          .update(playlist)
          .set({ likeCount: sql`${playlist.likeCount} + 1` })
          .where(eq(playlist.id, playlistId))
          .returning({ likeCount: playlist.likeCount })
        return { status: 'changed', likeCount: updated?.likeCount ?? 0 }
      })
    } catch (error) {
      throw dbError('[LIKE_PLAYLIST]', { playlistId, userId }, error)
    }
  },

  /**
   * Removes a like and decrements `like_count` in one transaction. Allowed at
   * any visibility (a user can always remove their own like); idempotent.
   *
   * @remarks On a private playlist a caller who is neither its owner nor a
   * previous liker gets `unavailable`, so existence and counts never leak.
   */
  async unlike(playlistId: number, userId: string): Promise<LikeResult> {
    try {
      return await db.transaction(async (tx) => {
        const [target] = await tx
          .select({
            visibility: playlist.visibility,
            likeCount: playlist.likeCount,
            ownerId: playlist.userId,
          })
          .from(playlist)
          .where(eq(playlist.id, playlistId))
          .for('update')
        if (!target) return { status: 'unavailable' }
        const removed = await tx
          .delete(playlistLike)
          .where(
            and(
              eq(playlistLike.playlistId, playlistId),
              eq(playlistLike.userId, userId)
            )
          )
          .returning({ userId: playlistLike.userId })
        if (!removed[0]) {
          const isHidden =
            target.visibility === 'private' && target.ownerId !== userId
          if (isHidden) return { status: 'unavailable' }
          return { status: 'unchanged', likeCount: target.likeCount }
        }
        const [updated] = await tx
          .update(playlist)
          .set({ likeCount: sql`greatest(${playlist.likeCount} - 1, 0)` })
          .where(eq(playlist.id, playlistId))
          .returning({ likeCount: playlist.likeCount })
        return { status: 'changed', likeCount: updated?.likeCount ?? 0 }
      })
    } catch (error) {
      throw dbError('[UNLIKE_PLAYLIST]', { playlistId, userId }, error)
    }
  },
}
