/**
 * Read functions of the dev-only scene-hash lab (S28 phase 1): which episodes
 * are indexed and the stored hashes of one of them.
 *
 * @module domains/search/repositories/scene-frame/lab
 */
import { fromSignedInt64 } from '@lib/image-hash'
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { EpisodeFrameHashes, IndexedAnimeEntry } from './types'

const EPISODES_PER_ANIME = 3

const hex = (signed: string): string =>
  fromSignedInt64(BigInt(signed)).toString(16).padStart(16, '0')

/** Lab queries over `scene_frame`. */
export const sceneFrameLabRepository = {
  /**
   * First indexed non-adult anime (skip scan over the unique index) with
   * their first indexed episodes.
   *
   * @throws {InfraError} On database failure (operation `SCENE_FRAME_LAB_LIST`)
   */
  async listIndexedAnime(limit: number): Promise<IndexedAnimeEntry[]> {
    try {
      const { rows } = await db.execute<{
        anime_id: number
        title: string
        episodes: number[]
      }>(sql`
        WITH RECURSIVE ids AS (
          (SELECT anime_id FROM scene_frame ORDER BY anime_id LIMIT 1)
          UNION ALL
          SELECT (SELECT anime_id FROM scene_frame
                  WHERE anime_id > ids.anime_id ORDER BY anime_id LIMIT 1)
          FROM ids WHERE ids.anime_id IS NOT NULL)
        SELECT i.anime_id, a.title,
               (SELECT array_agg(e) FROM (
                  SELECT DISTINCT episode AS e FROM scene_frame
                  WHERE anime_id = i.anime_id ORDER BY 1
                  LIMIT ${EPISODES_PER_ANIME}) x) AS episodes
        FROM (SELECT anime_id FROM ids WHERE anime_id IS NOT NULL
              LIMIT ${limit * 4}) i
        JOIN anime a ON a.mal_id = i.anime_id
        WHERE NOT a.is_adult
        ORDER BY i.anime_id
        LIMIT ${limit}`)
      return rows.map((r) => ({
        animeId: r.anime_id,
        title: r.title,
        episodes: r.episodes,
      }))
    } catch (error) {
      throw dbError('SCENE_FRAME_LAB_LIST', undefined, error)
    }
  },

  /**
   * The indexed episode `animeId`/`episode` (with the anime title), or `null`
   * when `scene_frame` has no rows for it.
   *
   * @throws {InfraError} On database failure (operation `SCENE_FRAME_LAB_FIND`)
   */
  async findIndexedEpisode(
    animeId: number,
    episode: number
  ): Promise<IndexedAnimeEntry | null> {
    // NaN (no `?pick=`) must not reach SQL: it is not a valid integer param.
    if (!Number.isSafeInteger(animeId) || !Number.isSafeInteger(episode))
      return null
    try {
      const { rows } = await db.execute<{ title: string }>(sql`
        SELECT a.title FROM anime a
        WHERE a.mal_id = ${animeId}
          AND EXISTS (SELECT 1 FROM scene_frame
                      WHERE anime_id = ${animeId} AND episode = ${episode})`)
      return rows[0]
        ? { animeId, title: rows[0].title, episodes: [episode] }
        : null
    } catch (error) {
      throw dbError('SCENE_FRAME_LAB_FIND', undefined, error)
    }
  },

  /**
   * Every indexed frame of one episode ordered by time; hashes are unsigned
   * 16-digit lowercase hex.
   *
   * @throws {InfraError} On database failure (operation `SCENE_FRAME_LAB_EPISODE`)
   */
  async listEpisodeHashes(
    animeId: number,
    episode: number
  ): Promise<EpisodeFrameHashes[]> {
    try {
      const { rows } = await db.execute<{
        pts_ms: number
        phash: string
        dhash: string
      }>(sql`
        SELECT pts_ms, phash::text AS phash, dhash::text AS dhash
        FROM scene_frame
        WHERE anime_id = ${animeId} AND episode = ${episode}
        ORDER BY pts_ms`)
      return rows.map((r) => ({
        ptsMs: Number(r.pts_ms),
        phash: hex(r.phash),
        dhash: hex(r.dhash),
      }))
    } catch (error) {
      throw dbError('SCENE_FRAME_LAB_EPISODE', undefined, error)
    }
  },
}
