/**
 * Data access for the relational user anime list.
 *
 * @module domains/user/repositories/user-list/repository
 */
import { db } from '@db/client'
import { userAnimeList } from '@db/schemas/user-media'
import { and, desc, eq, notInArray, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { referencedAnimeNotFound } from '@user/errors'
import { getForeignKeyTarget } from '@user/utils/foreign-key-violation'
import type { UserListEntry } from '@user/schemas/user-list-schema'

const DEFAULT_LIST_STATUS = 'plan_to_watch'

export interface UserListRow {
  userId: string
  animeId: number
  status: string
  isFavorite: boolean
  score: number | null
  episodesWatched: number | null
  addedAt: Date
  updatedAt: Date
}

export const userListRepository = {
  async getUserList(
    userId: string,
    filters: { status?: string; isFavorite?: boolean } = {}
  ): Promise<UserListRow[]> {
    try {
      const conditions = [eq(userAnimeList.userId, userId)]
      if (filters.status)
        conditions.push(eq(userAnimeList.status, filters.status))
      if (filters.isFavorite !== undefined)
        conditions.push(eq(userAnimeList.isFavorite, filters.isFavorite))
      const rows = await db
        .select()
        .from(userAnimeList)
        .where(and(...conditions))
        .orderBy(desc(userAnimeList.updatedAt))
      return rows as UserListRow[]
    } catch (error) {
      throw dbError('[GET_USER_LIST]', { userId }, error)
    }
  },

  /**
   * Advances a title after an episode was completed, in ONE statement.
   *
   * @remarks
   * `episodesWatched` only grows (`GREATEST`), `completed` and `dropped`
   * rows are left untouched (`setWhere`), and anything else becomes
   * `watching`, or `completed` on the last episode. A missing row is inserted
   * the same way. `total` null or 0 means the last episode is unknown.
   */
  async advanceFromProgress(
    userId: string,
    animeId: number,
    episodeNumber: number,
    total: number | null
  ): Promise<void> {
    const known = total !== null && total > 0
    const watched = known ? Math.min(episodeNumber, total) : episodeNumber
    const status = known && episodeNumber >= total ? 'completed' : 'watching'
    try {
      await db
        .insert(userAnimeList)
        .values({ userId, animeId, status, episodesWatched: watched })
        .onConflictDoUpdate({
          target: [userAnimeList.userId, userAnimeList.animeId],
          set: {
            status,
            episodesWatched: sql`greatest(coalesce(${userAnimeList.episodesWatched}, 0), ${watched}::int)`,
            updatedAt: new Date(),
          },
          setWhere: notInArray(userAnimeList.status, ['completed', 'dropped']),
        })
    } catch (error) {
      if (getForeignKeyTarget(error) === 'anime')
        throw referencedAnimeNotFound(animeId, error)
      throw dbError('[ADVANCE_USER_LIST]', { userId, animeId }, error)
    }
  },

  async upsertUserList(
    userId: string,
    entry: UserListEntry
  ): Promise<UserListRow> {
    try {
      const rows = await db
        .insert(userAnimeList)
        .values({
          userId,
          animeId: entry.animeId,
          status: entry.status ?? DEFAULT_LIST_STATUS,
          isFavorite: entry.isFavorite ?? false,
          score: entry.score ?? null,
          episodesWatched: entry.episodesWatched ?? null,
        })
        .onConflictDoUpdate({
          target: [userAnimeList.userId, userAnimeList.animeId],
          // Only fields the caller sent: an omitted field keeps its stored value.
          set: {
            ...(entry.status !== undefined && { status: entry.status }),
            ...(entry.isFavorite !== undefined && {
              isFavorite: entry.isFavorite,
            }),
            ...(entry.score !== undefined && { score: entry.score }),
            ...(entry.episodesWatched !== undefined && {
              episodesWatched: entry.episodesWatched,
            }),
            updatedAt: new Date(),
          },
        })
        .returning()
      return rows[0] as UserListRow
    } catch (error) {
      if (getForeignKeyTarget(error) === 'anime')
        throw referencedAnimeNotFound(entry.animeId, error)
      throw dbError(
        '[UPSERT_USER_LIST]',
        { userId, animeId: entry.animeId },
        error
      )
    }
  },

  async deleteUserList(
    userId: string,
    animeId: number
  ): Promise<UserListRow | null> {
    try {
      const rows = await db
        .delete(userAnimeList)
        .where(
          and(
            eq(userAnimeList.userId, userId),
            eq(userAnimeList.animeId, animeId)
          )
        )
        .returning()
      return (rows[0] as UserListRow) ?? null
    } catch (error) {
      throw dbError('[DELETE_USER_LIST]', { userId, animeId }, error)
    }
  },
}
