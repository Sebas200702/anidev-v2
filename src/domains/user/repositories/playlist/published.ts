/**
 * Reads of published and unlisted playlists (search, by id).
 *
 * @module domains/user/repositories/playlist/published
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { compactFoldedContainsSql, searchContainsSql } from '@lib/db/text-rank'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { MAX_PUBLISHED_PAGE_SIZE } from '@user/constants'
import { dbError } from '@shared/errors/db-errors'
import { SHARED_VISIBILITIES, summaryColumns } from './helpers'
import type { FindPublishedParams, PlaylistSummaryRow } from './types'

export const playlistPublishedRepository = {
  /** Published or unlisted playlist by id (any viewer), or `undefined`. */
  async findSharedById(
    playlistId: number
  ): Promise<PlaylistSummaryRow | undefined> {
    try {
      const rows = await db
        .select(summaryColumns)
        .from(playlist)
        .where(
          and(
            eq(playlist.id, playlistId),
            inArray(playlist.visibility, SHARED_VISIBILITIES)
          )
        )
        .limit(1)
      return rows[0]
    } catch (error) {
      throw dbError('[FIND_SHARED_PLAYLIST]', { playlistId }, error)
    }
  },

  /** Published playlist by id (any viewer), or `undefined`; unlisted is excluded. */
  async findPublishedById(
    playlistId: number
  ): Promise<PlaylistSummaryRow | undefined> {
    try {
      const rows = await db
        .select(summaryColumns)
        .from(playlist)
        .where(
          and(eq(playlist.id, playlistId), eq(playlist.visibility, 'published'))
        )
        .limit(1)
      return rows[0]
    } catch (error) {
      throw dbError('[FIND_PUBLISHED_PLAYLIST]', { playlistId }, error)
    }
  },

  /** Published playlists, optionally filtered by a name fragment. */
  async findPublished({
    ownerKind,
    query,
    sort,
    limit,
    offset,
  }: FindPublishedParams): Promise<PlaylistSummaryRow[]> {
    try {
      // Folded on both sides, spaces ignored (`playlist_name_fold_trgm_idx`).
      const byName = query?.trim()
        ? (compactFoldedContainsSql(playlist.name, query) ??
          searchContainsSql(playlist.name, query))
        : undefined
      return await db
        .select(summaryColumns)
        .from(playlist)
        .where(
          and(
            eq(playlist.visibility, 'published'),
            ownerKind ? eq(playlist.ownerKind, ownerKind) : undefined,
            byName
          )
        )
        .orderBy(
          ...(sort === 'likes'
            ? [desc(playlist.likeCount), desc(playlist.publishedAt)]
            : [desc(playlist.publishedAt)]),
          desc(playlist.id)
        )
        .limit(Math.min(limit, MAX_PUBLISHED_PAGE_SIZE))
        .offset(offset)
    } catch (error) {
      throw dbError('[FIND_PUBLISHED_PLAYLISTS]', { query, sort }, error)
    }
  },
}
