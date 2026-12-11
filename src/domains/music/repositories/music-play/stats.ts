/**
 * Per-track play counts of one user, behind the "For you" mixes.
 *
 * @module domains/music/repositories/music-play/stats
 */
import { db } from '@db/client'
import { musicPlay } from '@db/schemas/music-play'
import { desc, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import type { PlayStat } from './types'

/**
 * One row per track the user ever played: all-time `total`, `recent` plays
 * since `recentSince` and the last play; most recently played first, then id.
 *
 * @param limit - Most tracks returned
 */
export const findPlayStatsByUser = async (
  userId: string,
  recentSince: Date,
  limit: number
): Promise<PlayStat[]> => {
  try {
    const rows = await db
      .select({
        id: musicPlay.musicId,
        total: sql<number>`count(*)::int`,
        recent: sql<number>`(count(*) filter (where ${musicPlay.playedAt} >= ${recentSince.toISOString()}::timestamptz))::int`,
        lastPlayedAt: sql<Date>`max(${musicPlay.playedAt})`,
      })
      .from(musicPlay)
      .where(eq(musicPlay.userId, userId))
      .groupBy(musicPlay.musicId)
      .orderBy(desc(sql`max(${musicPlay.playedAt})`), musicPlay.musicId)
      .limit(limit)
    return rows.map((row) => ({
      ...row,
      lastPlayedAt: new Date(row.lastPlayedAt),
    }))
  } catch (error) {
    throw dbError('[FIND_PLAY_STATS_BY_USER]', { userId }, error)
  }
}
