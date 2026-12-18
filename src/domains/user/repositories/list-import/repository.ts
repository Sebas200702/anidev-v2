/**
 * Bulk upsert of imported list entries into `user_anime_list`.
 *
 * @module domains/user/repositories/list-import/repository
 */
import { db } from '@db/client'
import { userAnimeList } from '@db/schemas/user-media'
import { sql } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'
import { mapSequentially } from '@utils/sequential'
import { IMPORT_CHUNK_SIZE } from '@user/constants'
import type { ImportListResult, ImportListRow } from './types'

/**
 * Newest wins: an existing row is only overwritten when the remote entry is
 * strictly newer. `is_favorite` is deliberately absent from the update.
 */
const conflictUpdate = {
  set: {
    status: sql`excluded.status`,
    score: sql`excluded.score`,
    episodesWatched: sql`excluded.episodes_watched`,
    updatedAt: sql`excluded.updated_at`,
  },
  setWhere: sql`${userAnimeList.updatedAt} < excluded.updated_at`,
}

export const importListRepository = {
  /**
   * Upserts imported entries for one user in a single transaction.
   *
   * @param userId - Owner of the list
   * @param rows - Entries with unique `animeId`s (a duplicate would make Postgres reject the statement)
   * @returns Counts of inserted and overwritten rows
   * @throws {InfraError} On database failure (the transaction rolls back)
   */
  async importListEntries(
    userId: string,
    rows: ImportListRow[]
  ): Promise<ImportListResult> {
    return wrapDb(
      '[IMPORT_LIST_ENTRIES]',
      { userId, count: rows.length },
      async () => {
        return await db.transaction(async (tx) => {
          const result = { created: 0, updated: 0 }
          const chunks = Array.from(
            { length: Math.ceil(rows.length / IMPORT_CHUNK_SIZE) },
            (_, index) =>
              rows.slice(
                index * IMPORT_CHUNK_SIZE,
                (index + 1) * IMPORT_CHUNK_SIZE
              )
          )
          // Sequential on purpose: one transaction is one connection, and
          // statements on it must not interleave.
          await mapSequentially(chunks, async (chunk) => {
            const written = await tx
              .insert(userAnimeList)
              .values(
                chunk.map((row) => ({
                  userId,
                  animeId: row.animeId,
                  status: row.status,
                  score: row.score,
                  episodesWatched: row.episodesWatched,
                  // `addedAt` keeps its `now()` default: when it joined AniDev, not the provider.
                  updatedAt: row.updatedAt,
                }))
              )
              .onConflictDoUpdate({
                target: [userAnimeList.userId, userAnimeList.animeId],
                ...conflictUpdate,
              })
              // `xmax = 0` is true only for freshly inserted rows; rows the
              // `setWhere` guard rejected are absent from RETURNING, so they
              // count as neither created nor updated.
              .returning({
                animeId: userAnimeList.animeId,
                inserted: sql<boolean>`(xmax = 0)`,
              })
            for (const { inserted } of written) {
              if (inserted) result.created += 1
              else result.updated += 1
            }
          })
          return result
        })
      }
    )
  },
}
