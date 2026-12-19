/**
 * Conflict-aware upsert of one watch-progress row (newest-wins in SQL).
 *
 * @module domains/user/repositories/watch-progress/upsert-row
 */
import { db } from '@db/client'
import { watchProgress } from '@db/schemas/user-media'
import { and, gte, lt, lte, or, sql } from 'drizzle-orm'
import { NEWEST_WINS_TOLERANCE_MS } from '@user/utils/is-newer-or-better'
import type { WatchProgressEntry } from '@user/schemas/watch-progress-schema'

export interface WatchProgressRow {
  userId: string
  animeId: number
  episodeId: number
  episodeNumber: number
  progressSeconds: number
  durationSeconds: number | null
  completed: boolean
  watchedAt: Date
  updatedAt: Date
}

/** Writes `entry`; `undefined` when the newest-wins rule rejected it. */
export const upsertRow = async (
  userId: string,
  entry: WatchProgressEntry,
  completed: boolean
): Promise<WatchProgressRow | undefined> => {
  const now = new Date()
  const windowStart = new Date(now.getTime() - NEWEST_WINS_TOLERANCE_MS)
  const windowEnd = new Date(now.getTime() + NEWEST_WINS_TOLERANCE_MS)
  const rows = await db
    .insert(watchProgress)
    .values({
      userId,
      animeId: entry.animeId,
      episodeId: entry.episodeId,
      episodeNumber: entry.episodeNumber ?? 1,
      progressSeconds: entry.progressSeconds,
      durationSeconds: entry.durationSeconds ?? null,
      completed,
      watchedAt: now,
    })
    .onConflictDoUpdate({
      target: [watchProgress.userId, watchProgress.episodeId],
      set: {
        ...(entry.episodeNumber !== undefined && {
          episodeNumber: entry.episodeNumber,
        }),
        progressSeconds: entry.progressSeconds,
        ...(entry.durationSeconds !== undefined && {
          durationSeconds: entry.durationSeconds,
        }),
        // Sticky: a completed episode stays completed.
        completed: sql`${watchProgress.completed} OR ${completed}`,
        watchedAt: now,
      },
      setWhere: or(
        lt(watchProgress.updatedAt, windowStart),
        and(
          gte(watchProgress.updatedAt, windowStart),
          lte(watchProgress.updatedAt, windowEnd),
          lt(watchProgress.progressSeconds, entry.progressSeconds)
        )
      ),
    })
    .returning()
  return rows[0] as WatchProgressRow | undefined
}
