/**
 * Data access for watch progress.
 *
 * @module domains/user/repositories/watch-progress/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import { watchProgress } from '@db/schemas/user-media'
import { and, eq, gte, lt, lte, or, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import {
  referencedAnimeNotFound,
  referencedEpisodeNotFound,
} from '@user/errors'
import { getForeignKeyTarget } from '@user/utils/foreign-key-violation'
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

export const watchProgressRepository = {
  async getWatchProgress(userId: string): Promise<WatchProgressRow[]> {
    try {
      const rows = await db
        .select()
        .from(watchProgress)
        .where(eq(watchProgress.userId, userId))
      return rows as WatchProgressRow[]
    } catch (error) {
      throw dbError('[GET_WATCH_PROGRESS]', { userId }, error)
    }
  },

  /** Point lookup on the `(user_id, episode_id)` primary key. */
  async getWatchProgressByEpisode(
    userId: string,
    episodeId: number
  ): Promise<WatchProgressRow | undefined> {
    try {
      const rows = await db
        .select()
        .from(watchProgress)
        .where(
          and(
            eq(watchProgress.userId, userId),
            eq(watchProgress.episodeId, episodeId)
          )
        )
        .limit(1)
      return rows[0] as WatchProgressRow | undefined
    } catch (error) {
      throw dbError('[GET_WATCH_PROGRESS_BY_EPISODE]', { userId }, error)
    }
  },

  /** Returns the episode number when `episodeId` belongs to `animeId`. */
  async findEpisodeNumber(
    animeId: number,
    episodeId: number
  ): Promise<number | undefined> {
    try {
      const rows = await db
        .select({ number: episode.number })
        .from(episode)
        .where(and(eq(episode.id, episodeId), eq(episode.animeId, animeId)))
        .limit(1)
      return rows[0]?.number
    } catch (error) {
      throw dbError('[FIND_EPISODE]', { animeId, episodeId }, error)
    }
  },

  /** Total episodes of an anime, `null` while unknown (airing). */
  async findEpisodeCount(animeId: number): Promise<number | null> {
    try {
      const rows = await db
        .select({ total: anime.episodes })
        .from(anime)
        .where(eq(anime.malId, animeId))
        .limit(1)
      return rows[0]?.total ?? null
    } catch (error) {
      throw dbError('[FIND_EPISODE_COUNT]', { animeId }, error)
    }
  },

  /**
   * Upserts one episode's progress, resolving conflicts atomically.
   *
   * @remarks
   * The newest-or-better rule (`NEWEST_WINS_TOLERANCE_MS`, see
   * `docs/specs/watch/progress-sync/spec.md`) lives in the `WHERE` of the
   * conflict update, so two concurrent writers cannot both pass a stale
   * read-then-write check. When the rule rejects the write the stored row is
   * returned untouched. `animeId` is never rewritten on conflict.
   */
  async upsertWatchProgress(
    userId: string,
    entry: WatchProgressEntry,
    completed: boolean
  ): Promise<WatchProgressRow> {
    try {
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
            updatedAt: now,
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
      if (rows[0]) return rows[0] as WatchProgressRow
      const stored = await this.getWatchProgressByEpisode(
        userId,
        entry.episodeId
      )
      if (stored) return stored
      throw dbError('[UPSERT_WATCH_PROGRESS]', { userId }, 'row vanished')
    } catch (error) {
      const target = getForeignKeyTarget(error)
      if (target === 'episode')
        throw referencedEpisodeNotFound(entry.animeId, entry.episodeId, error)
      if (target === 'anime')
        throw referencedAnimeNotFound(entry.animeId, error)
      throw dbError(
        '[UPSERT_WATCH_PROGRESS]',
        { userId, animeId: entry.animeId },
        error
      )
    }
  },
  /** Deletes every progress row of a user. */
  async clearWatchProgress(userId: string): Promise<number> {
    try {
      const rows = await db
        .delete(watchProgress)
        .where(eq(watchProgress.userId, userId))
        .returning({ episodeId: watchProgress.episodeId })
      return rows.length
    } catch (error) {
      throw dbError('[CLEAR_WATCH_PROGRESS]', { userId }, error)
    }
  },
}
