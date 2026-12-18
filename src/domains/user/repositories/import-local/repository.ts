/**
 * Data access for the guest-progress import.
 *
 * @module domains/user/repositories/import-local/repository
 */
import { and, eq, inArray, lt, or, sql } from 'drizzle-orm'
import { db } from '@db/client'
import { episode } from '@db/schemas/episode'
import { manga } from '@db/schemas/manga'
import { mangaProgress } from '@db/schemas/manga-progress'
import { watchProgress } from '@db/schemas/user-media'
import { dbError } from '@shared/errors/db-errors'
import type {
  CatalogEpisode,
  EpisodeProgressRow,
  EpisodeRef,
  MangaProgressRow,
} from './types'

export const importLocalRepository = {
  /** Catalog episodes matching the `(animeId, number)` pairs. */
  async findEpisodes(refs: EpisodeRef[]): Promise<CatalogEpisode[]> {
    if (refs.length === 0) return []
    try {
      return await db
        .select({
          id: episode.id,
          animeId: episode.animeId,
          number: episode.number,
        })
        .from(episode)
        .where(
          or(
            ...refs.map((ref) =>
              and(
                eq(episode.animeId, ref.animeId),
                eq(episode.number, ref.episodeNumber)
              )
            )
          )
        )
    } catch (error) {
      throw dbError(
        '[IMPORT_LOCAL_FIND_EPISODES]',
        { count: refs.length },
        error
      )
    }
  },

  /** The ids, out of `ids`, that exist in the manga catalog. */
  async findMangaIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) return []
    try {
      const rows = await db
        .select({ malId: manga.malId })
        .from(manga)
        .where(inArray(manga.malId, ids))
      return rows.map((row) => row.malId)
    } catch (error) {
      throw dbError('[IMPORT_LOCAL_FIND_MANGA]', { count: ids.length }, error)
    }
  },

  /**
   * Upserts episode positions in one statement; a stored row is replaced only
   * when it is older than the imported one (decided in the conflict clause,
   * so a concurrent writer cannot be overwritten by a stale read).
   *
   * @returns How many rows were inserted or replaced
   */
  async upsertEpisodes(
    userId: string,
    rows: EpisodeProgressRow[]
  ): Promise<number> {
    if (rows.length === 0) return 0
    try {
      const written = await db
        .insert(watchProgress)
        .values(
          rows.map((row) => ({ ...row, userId, watchedAt: row.updatedAt }))
        )
        .onConflictDoUpdate({
          target: [watchProgress.userId, watchProgress.episodeId],
          set: {
            episodeNumber: sql`excluded.episode_number`,
            progressSeconds: sql`excluded.progress_seconds`,
            durationSeconds: sql`coalesce(excluded.duration_seconds, ${watchProgress.durationSeconds})`,
            // Sticky: a completed episode stays completed.
            completed: sql`${watchProgress.completed} OR excluded.completed`,
            watchedAt: sql`excluded.watched_at`,
            updatedAt: sql`excluded.updated_at`,
          },
          setWhere: lt(watchProgress.updatedAt, sql`excluded.updated_at`),
        })
        .returning({ episodeId: watchProgress.episodeId })
      return written.length
    } catch (error) {
      throw dbError('[IMPORT_LOCAL_EPISODES]', { userId }, error)
    }
  },

  /**
   * Upserts reading positions; an older stored position is replaced, a newer
   * one is kept.
   *
   * @returns How many rows were inserted or replaced
   */
  async upsertManga(userId: string, rows: MangaProgressRow[]): Promise<number> {
    if (rows.length === 0) return 0
    try {
      const written = await db
        .insert(mangaProgress)
        .values(rows.map((row) => ({ ...row, userId })))
        .onConflictDoUpdate({
          target: [mangaProgress.userId, mangaProgress.mangaId],
          set: {
            source: sql`excluded.source`,
            chapterId: sql`excluded.chapter_id`,
            chapterNumber: sql`excluded.chapter_number`,
            page: sql`excluded.page`,
            pageCount: sql`excluded.page_count`,
            updatedAt: sql`excluded.updated_at`,
          },
          setWhere: lt(mangaProgress.updatedAt, sql`excluded.updated_at`),
        })
        .returning({ mangaId: mangaProgress.mangaId })
      return written.length
    } catch (error) {
      throw dbError('[IMPORT_LOCAL_MANGA]', { userId }, error)
    }
  },
}
