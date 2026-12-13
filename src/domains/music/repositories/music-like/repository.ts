/**
 * @module domains/music/repositories/music-like/repository
 * @remarks Database access for song likes (`music_like`). A like is one row
 * per `(music, user)`, so adding and removing are idempotent and the count is
 * the number of rows.
 */
import { db } from '@db/client'
import { musicLike } from '@db/schemas/music-like'
import { and, count, eq } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

export const musicLikeRepository = {
  /** Stores a like; a second like by the same user changes nothing. */
  async addLike(musicId: number, userId: string): Promise<void> {
    try {
      await db
        .insert(musicLike)
        .values({ musicId, userId })
        .onConflictDoNothing()
    } catch (error) {
      throw dbError('[ADD_MUSIC_LIKE]', { musicId, userId }, error)
    }
  },

  /** Removes a like; removing one that does not exist changes nothing. */
  async removeLike(musicId: number, userId: string): Promise<void> {
    try {
      await db
        .delete(musicLike)
        .where(
          and(eq(musicLike.musicId, musicId), eq(musicLike.userId, userId))
        )
    } catch (error) {
      throw dbError('[REMOVE_MUSIC_LIKE]', { musicId, userId }, error)
    }
  },

  /** Number of users who like the song. */
  async countLikes(musicId: number): Promise<number> {
    try {
      const [row] = await db
        .select({ total: count() })
        .from(musicLike)
        .where(eq(musicLike.musicId, musicId))
      return row?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_MUSIC_LIKES]', { musicId }, error)
    }
  },

  /** `true` when the user likes the song. */
  async hasLiked(musicId: number, userId: string): Promise<boolean> {
    try {
      const rows = await db
        .select({ userId: musicLike.userId })
        .from(musicLike)
        .where(
          and(eq(musicLike.musicId, musicId), eq(musicLike.userId, userId))
        )
        .limit(1)
      return rows.length > 0
    } catch (error) {
      throw dbError('[HAS_MUSIC_LIKE]', { musicId, userId }, error)
    }
  },
}
