/**
 * @module domains/music/repositories/music-play/repository
 * @remarks Append-only: plays are inserted and read, never updated or deleted.
 */
import { db } from '@db/client'
import { musicPlay } from '@db/schemas/music-play'
import { and, count, desc, eq, gte, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { findPlayStatsByUser } from './stats'
import type { NewMusicPlay } from './types'

export const musicPlayRepository = {
  findPlayStatsByUser,

  /** Full plays of one track (previews do not count), all time. */
  async countPlays(musicId: number): Promise<number> {
    try {
      const [row] = await db
        .select({ total: count() })
        .from(musicPlay)
        .where(
          and(eq(musicPlay.musicId, musicId), eq(musicPlay.source, 'full'))
        )
      return row?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_MUSIC_PLAYS]', { musicId }, error)
    }
  },

  /** Appends one play. @throws {InfraError} On database failure. */
  async recordPlay(play: NewMusicPlay): Promise<void> {
    try {
      await db.insert(musicPlay).values(play)
    } catch (error) {
      throw dbError('[RECORD_MUSIC_PLAY]', { musicId: play.musicId }, error)
    }
  },

  /**
   * Distinct tracks a user played since `since`, most recently played first.
   *
   * @param limit - Most tracks to return
   */
  async findPlayedByUser(
    userId: string,
    since: Date,
    limit: number
  ): Promise<number[]> {
    try {
      const rows = await db
        .select({ id: musicPlay.musicId })
        .from(musicPlay)
        .where(
          and(eq(musicPlay.userId, userId), gte(musicPlay.playedAt, since))
        )
        .groupBy(musicPlay.musicId)
        .orderBy(desc(sql`max(${musicPlay.playedAt})`), musicPlay.musicId)
        .limit(limit)
      return rows.map((row) => row.id)
    } catch (error) {
      throw dbError('[FIND_PLAYED_BY_USER]', { userId }, error)
    }
  },
}
