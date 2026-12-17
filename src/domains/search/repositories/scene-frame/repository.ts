/**
 * Banded candidate lookup over `scene_frame` with an exact `bit_count`
 * re-rank (S21). Adult anime are always excluded.
 *
 * @module domains/search/repositories/scene-frame/repository
 *
 * @remarks
 * Candidates are the rows equal to the query on ANY of the eight 16-bit band
 * columns (a BitmapOr of the eight btrees); two hashes within combined
 * distance 7 always share a band (pigeonhole), farther ones only sometimes.
 * Candidates are then ranked exactly, ties broken by anime / episode / time.
 */
import { toSignedInt64 } from '@lib/image-hash'
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { SCENE_BANDS, sceneBandValues } from './bands'
import type { FindSceneFramesInput, SceneFrameHit } from './types'

interface HitRow extends Record<string, unknown> {
  anime_id: number
  episode: number
  pts_ms: number
  distance: number
  segment: 'op' | 'ed' | null
}

const bandMatch = (bands: number[]) =>
  sql.join(
    Array.from(
      { length: SCENE_BANDS },
      (_, i) => sql`${sql.raw(`f.b${i}`)} = ${bands[i]}`
    ),
    sql` OR `
  )

/** Repository for the own scene index lookup. */
export const sceneFrameRepository = {
  /**
   * Frames of non-adult anime sharing a band with the query hashes, best
   * (smallest distance) first.
   *
   * @throws {InfraError} On database failure (operation `SCENE_FRAME_NEAREST`)
   */
  async findNearest(input: FindSceneFramesInput): Promise<SceneFrameHit[]> {
    const phash = toSignedInt64(input.phash).toString()
    const dhash = toSignedInt64(input.dhash).toString()
    const bands = sceneBandValues(input.phash, input.dhash)
    try {
      const { rows } = await db.execute<HitRow>(sql`
        SELECT f.anime_id, f.episode, f.pts_ms, f.segment,
               (bit_count((f.phash # ${phash}::bigint)::bit(64))
                + bit_count((f.dhash # ${dhash}::bigint)::bit(64)))::int
                 AS distance
        FROM scene_frame f
        JOIN anime a ON a.mal_id = f.anime_id
        WHERE (${bandMatch(bands)}) AND NOT a.is_adult
        ORDER BY distance, f.anime_id, f.episode, f.pts_ms
        LIMIT ${input.limit}`)
      return rows.map((r) => ({
        animeId: r.anime_id,
        episode: r.episode,
        ptsMs: r.pts_ms,
        distance: r.distance,
        ...(r.segment && { segment: r.segment }),
      }))
    } catch (error) {
      throw dbError('SCENE_FRAME_NEAREST', undefined, error)
    }
  },
}
