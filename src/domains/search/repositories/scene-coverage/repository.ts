/**
 * Coverage of the crowd scene index per episode (S29).
 *
 * @module domains/search/repositories/scene-coverage/repository
 * @remarks
 * `scene_coverage.covered` is an `int4multirange` of milliseconds. Unions use
 * the multirange `+` operator, so overlapping or adjacent ranges merge.
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { parseMultirange } from './multirange'
import type { CoverageRange } from './types'

export const sceneCoverageRepository = {
  /** Ranges already covered for an episode (`[]` when no row). */
  async getCovered(animeId: number, episode: number): Promise<CoverageRange[]> {
    try {
      const { rows } = await db.execute<{ covered: string }>(sql`
        SELECT covered::text AS covered FROM scene_coverage
        WHERE anime_id = ${animeId} AND episode = ${episode}`)
      return parseMultirange(rows[0]?.covered ?? null)
    } catch (error) {
      throw dbError('scene coverage read', { animeId, episode }, error)
    }
  },

  /** `true` when the batch indexer (non-crowd source) has frames of the episode. */
  async hasNonCrowdFrames(animeId: number, episode: number): Promise<boolean> {
    try {
      const { rows } = await db.execute(sql`
        SELECT 1 FROM scene_frame
        WHERE anime_id = ${animeId} AND episode = ${episode}
          AND (source IS NULL OR source NOT LIKE 'crowd:%')
        LIMIT 1`)
      return rows.length > 0
    } catch (error) {
      throw dbError('scene frame existence check', { animeId, episode }, error)
    }
  },

  /** Unions `[startMs, endMs)` into the episode coverage (upsert). */
  async unionRange(
    animeId: number,
    episode: number,
    startMs: number,
    endMs: number
  ): Promise<void> {
    try {
      await db.execute(sql`
        INSERT INTO scene_coverage (anime_id, episode, covered, updated_at)
        VALUES (${animeId}, ${episode},
          int4multirange(int4range(${startMs}, ${endMs}, '[)')), now())
        ON CONFLICT (anime_id, episode) DO UPDATE
        SET covered = scene_coverage.covered + EXCLUDED.covered,
            updated_at = now()`)
    } catch (error) {
      throw dbError('scene coverage union', { animeId, episode }, error)
    }
  },
}
