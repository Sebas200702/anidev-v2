/**
 * Track membership and ordering of a playlist.
 *
 * @module domains/user/repositories/playlist/tracks
 */
import { db } from '@db/client'
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { and, asc, eq, max, sql } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'
import { isPermutation } from './helpers'
import type {
  AddTrackResult,
  PlaylistTrackRow,
  ReorderResult,
} from '@user/types/playlist-repository-types'

export const playlistTracksRepository = {
  /** Tracks in playback order. */
  async listTracks(playlistId: number): Promise<PlaylistTrackRow[]> {
    return wrapDb('[LIST_PLAYLIST_TRACKS]', { playlistId }, async () => {
      return await db
        .select({
          musicId: playlistTrack.musicId,
          position: playlistTrack.position,
        })
        .from(playlistTrack)
        .where(eq(playlistTrack.playlistId, playlistId))
        .orderBy(asc(playlistTrack.position), asc(playlistTrack.musicId))
    })
  },

  /**
   * Appends a track at the end unless it is already there or the cap is hit.
   *
   * @param maxTracks - Tracks the playlist may hold
   */
  async addTrack(
    playlistId: number,
    musicId: number,
    maxTracks: number
  ): Promise<AddTrackResult> {
    return wrapDb('[ADD_PLAYLIST_TRACK]', { playlistId, musicId }, async () => {
      return await db.transaction(async (tx) => {
        await tx
          .select({ id: playlist.id })
          .from(playlist)
          .where(eq(playlist.id, playlistId))
          .for('update')
        const [stats] = await tx
          .select({
            total: sql<number>`count(*)::int`,
            last: max(playlistTrack.position),
          })
          .from(playlistTrack)
          .where(eq(playlistTrack.playlistId, playlistId))
        if ((stats?.total ?? 0) >= maxTracks) return { status: 'full' }
        const position = (stats?.last ?? -1) + 1
        const inserted = await tx
          .insert(playlistTrack)
          .values({ playlistId, musicId, position })
          .onConflictDoNothing()
          .returning({ position: playlistTrack.position })
        if (!inserted[0]) return { status: 'duplicate' }
        await tx
          .update(playlist)
          .set({ updatedAt: new Date() })
          .where(eq(playlist.id, playlistId))
        return { status: 'added', position }
      })
    })
  },

  /** Removes one track under the playlist lock; `false` when absent. */
  async removeTrack(playlistId: number, musicId: number): Promise<boolean> {
    return wrapDb(
      '[REMOVE_PLAYLIST_TRACK]',
      { playlistId, musicId },
      async () => {
        return await db.transaction(async (tx) => {
          await tx
            .select({ id: playlist.id })
            .from(playlist)
            .where(eq(playlist.id, playlistId))
            .for('update')
          const removed = await tx
            .delete(playlistTrack)
            .where(
              and(
                eq(playlistTrack.playlistId, playlistId),
                eq(playlistTrack.musicId, musicId)
              )
            )
            .returning({ musicId: playlistTrack.musicId })
          if (removed.length === 0) return false
          await tx
            .update(playlist)
            .set({ updatedAt: new Date() })
            .where(eq(playlist.id, playlistId))
          return true
        })
      }
    )
  },

  /**
   * Rewrites positions to `0..n-1` following `musicIds` in one transaction.
   *
   * @remarks The track set is read under the playlist lock, so a concurrent
   * add or remove cannot make a validated permutation stale; a
   * non-permutation answers `invalid` and writes nothing.
   */
  async reorder(
    playlistId: number,
    musicIds: number[]
  ): Promise<ReorderResult> {
    return wrapDb('[REORDER_PLAYLIST_TRACKS]', { playlistId }, async () => {
      return await db.transaction(async (tx) => {
        await tx
          .select({ id: playlist.id })
          .from(playlist)
          .where(eq(playlist.id, playlistId))
          .for('update')
        const current = await tx
          .select({ musicId: playlistTrack.musicId })
          .from(playlistTrack)
          .where(eq(playlistTrack.playlistId, playlistId))
        const isValid = isPermutation(
          current.map((track) => track.musicId),
          musicIds
        )
        if (!isValid) return 'invalid'
        if (musicIds.length === 0) return 'ok'
        const values = sql.join(
          musicIds.map((id, index) => sql`(${id}::int, ${index}::int)`),
          sql`, `
        )
        await tx.execute(
          sql`UPDATE playlist_track AS t SET position = v.pos FROM (VALUES ${values}) AS v(music_id, pos) WHERE t.playlist_id = ${playlistId} AND t.music_id = v.music_id`
        )
        await tx
          .update(playlist)
          .set({ updatedAt: new Date() })
          .where(eq(playlist.id, playlistId))
        return 'ok'
      })
    })
  },
}
