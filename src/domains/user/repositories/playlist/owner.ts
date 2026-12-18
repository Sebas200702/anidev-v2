/**
 * Owner-scoped playlist CRUD.
 *
 * @module domains/user/repositories/playlist/owner
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { and, desc, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { lockUserPlaylists, summaryColumns } from './helpers'
import type {
  CreateResult,
  PlaylistPatch,
  PlaylistRow,
  PlaylistSummaryRow,
  PlaylistVisibility,
} from './types'

export const playlistOwnerRepository = {
  /** Playlists of one user, most recently updated first. */
  async listByUser(userId: string): Promise<PlaylistSummaryRow[]> {
    try {
      return await db
        .select(summaryColumns)
        .from(playlist)
        .where(eq(playlist.userId, userId))
        .orderBy(desc(playlist.updatedAt), desc(playlist.id))
    } catch (error) {
      throw dbError('[LIST_PLAYLISTS]', { userId }, error)
    }
  },

  async countByUser(userId: string): Promise<number> {
    try {
      const [row] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(playlist)
        .where(eq(playlist.userId, userId))
      return row?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_PLAYLISTS]', { userId }, error)
    }
  },

  /** Owner-scoped lookup: another user's playlist is `undefined`. */
  async findOwned(
    userId: string,
    playlistId: number
  ): Promise<PlaylistSummaryRow | undefined> {
    try {
      const rows = await db
        .select(summaryColumns)
        .from(playlist)
        .where(and(eq(playlist.id, playlistId), eq(playlist.userId, userId)))
        .limit(1)
      return rows[0]
    } catch (error) {
      throw dbError('[FIND_PLAYLIST]', { userId, playlistId }, error)
    }
  },

  async create(userId: string, name: string): Promise<PlaylistRow> {
    try {
      const rows = await db
        .insert(playlist)
        .values({ userId, name })
        .returning()
      return rows[0] as PlaylistRow
    } catch (error) {
      throw dbError('[CREATE_PLAYLIST]', { userId }, error)
    }
  },

  /**
   * Creates a playlist unless the user already owns `maxPlaylists`; the
   * per-user lock makes the count and the insert atomic.
   */
  async createWithinCap(
    userId: string,
    name: string,
    maxPlaylists: number,
    visibility: PlaylistVisibility = 'private'
  ): Promise<CreateResult> {
    try {
      return await db.transaction(async (tx) => {
        await lockUserPlaylists(tx, userId)
        const [owned] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(playlist)
          .where(eq(playlist.userId, userId))
        if ((owned?.total ?? 0) >= maxPlaylists) return { status: 'limit' }
        const rows = await tx
          .insert(playlist)
          .values({
            userId,
            name,
            visibility,
            ...(visibility === 'published' && { publishedAt: new Date() }),
          })
          .returning()
        return { status: 'created', row: rows[0] as PlaylistRow }
      })
    } catch (error) {
      throw dbError('[CREATE_PLAYLIST]', { userId }, error)
    }
  },

  /**
   * Applies an owner patch. Publishing stamps `published_at` only the first
   * time; unpublishing leaves `published_at` and the likes untouched.
   */
  async update(playlistId: number, patch: PlaylistPatch): Promise<void> {
    try {
      await db
        .update(playlist)
        .set({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.description !== undefined && {
            description: patch.description || null,
          }),
          ...(patch.visibility !== undefined && {
            visibility: patch.visibility,
          }),
          ...(patch.visibility === 'published' && {
            publishedAt: sql`coalesce(${playlist.publishedAt}, now())`,
          }),
          updatedAt: new Date(),
        })
        .where(eq(playlist.id, playlistId))
    } catch (error) {
      throw dbError('[UPDATE_PLAYLIST]', { playlistId }, error)
    }
  },

  /** Deletes the playlist; its tracks go with it (`ON DELETE CASCADE`). */
  async remove(playlistId: number): Promise<void> {
    try {
      await db.delete(playlist).where(eq(playlist.id, playlistId))
    } catch (error) {
      throw dbError('[DELETE_PLAYLIST]', { playlistId }, error)
    }
  },
}
