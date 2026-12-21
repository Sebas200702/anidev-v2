/**
 * @module domains/music/repositories/music-lyrics/repository
 * @remarks Database access for raw lyrics (`music_lyrics`) and per-cut aligned
 * lyrics (`music_lyric_cut`). The DB is the alignment worker's queue.
 */
import { db } from '@db/client'
import {
  musicLyricCut,
  musicLyrics,
  type MusicLyricCutRow,
  type MusicLyricsRow,
  type NewMusicLyricsRow,
} from '@db/schemas/music-lyrics'
import { and, eq, sql } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'

export const musicLyricsRepository = {
  /**
   * Loads the raw lyrics of a track.
   *
   * @param musicId - Internal music identifier
   * @returns The row, or `undefined` when none is stored
   * @throws {InfraError} On database failure (`[LYRICS_BY_MUSIC_ID]`)
   */
  async findLyricsByMusicId(
    musicId: number
  ): Promise<MusicLyricsRow | undefined> {
    return wrapDb('[LYRICS_BY_MUSIC_ID]', { musicId }, async () => {
      const [row] = await db
        .select()
        .from(musicLyrics)
        .where(eq(musicLyrics.musicId, musicId))
        .limit(1)
      return row
    })
  },

  /**
   * Inserts or replaces the raw lyrics of a track.
   *
   * @param row - Lyrics to persist
   * @throws {InfraError} On database failure (`[LYRICS_UPSERT]`)
   */
  async upsertLyrics(row: NewMusicLyricsRow): Promise<void> {
    return wrapDb('[LYRICS_UPSERT]', { musicId: row.musicId }, async () => {
      const { musicId, ...rest } = row
      await db
        .insert(musicLyrics)
        .values(row)
        .onConflictDoUpdate({ target: musicLyrics.musicId, set: rest })
    })
  },

  /**
   * Loads the aligned-lyrics row of one cut.
   *
   * @returns The row, or `undefined` when the cut was never queued
   * @throws {InfraError} On database failure (`[LYRIC_CUT_FIND]`)
   */
  async findCut(
    musicId: number,
    cutKey: string
  ): Promise<MusicLyricCutRow | undefined> {
    return wrapDb('[LYRIC_CUT_FIND]', { musicId, cutKey }, async () => {
      const [row] = await db
        .select()
        .from(musicLyricCut)
        .where(
          and(
            eq(musicLyricCut.musicId, musicId),
            eq(musicLyricCut.cutKey, cutKey)
          )
        )
        .limit(1)
      return row
    })
  },

  /**
   * Queues a cut for alignment; a no-op when the row already exists.
   *
   * @throws {InfraError} On database failure (`[LYRIC_CUT_PENDING]`)
   */
  async upsertPendingCut(musicId: number, cutKey: string): Promise<void> {
    return wrapDb('[LYRIC_CUT_PENDING]', { musicId, cutKey }, async () => {
      await db
        .insert(musicLyricCut)
        .values({ musicId, cutKey, status: 'pending' })
        .onConflictDoUpdate({
          target: [musicLyricCut.musicId, musicLyricCut.cutKey],
          // Demand signal: the worker claims never-attempted rows by most
          // recent `updated_at`. Rows already tried keep their retry clock.
          set: { updatedAt: sql`now()` },
          setWhere: and(
            eq(musicLyricCut.status, 'pending'),
            eq(musicLyricCut.attempts, 0)
          ),
        })
    })
  },
}
