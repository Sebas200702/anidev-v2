/**
 * Read side of the learned image hashes: exact SHA-256 and Hamming-nearest
 * pHash over `active`, non-adult entries.
 *
 * @module domains/search/repositories/learned-image-hash/reads
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { toSignedInt64 } from '@lib/image-hash'
import type {
  FindNearestLearnedInput,
  LearnedMatchRow,
  LearnedRef,
  LearnedSource,
  LearnedStatus,
} from './types'

interface RefRow extends Record<string, unknown> {
  id: number
  anime_id: number
  source: string
  status: string
  user_id: string | null
}

interface NearRow extends RefRow {
  phash_distance: number
  dhash_distance: number
}

const toRef = (r: RefRow): LearnedRef => ({
  id: r.id,
  animeId: r.anime_id,
  source: r.source as LearnedSource,
  status: r.status as LearnedStatus,
  userId: r.user_id,
})

/** Lookups used by the hash layer. */
export const learnedReads = {
  /**
   * Active learned entries whose query bytes hash to `sha256`.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_BY_SHA256`)
   */
  async findBySha256(sha256: string): Promise<LearnedRef[]> {
    try {
      const { rows } = await db.execute<RefRow>(sql`
        SELECT l.id, l.anime_id, l.source, l.status, l.user_id
        FROM image_search_learned_hash l
        JOIN anime a ON a.mal_id = l.anime_id
        WHERE l.sha256 = ${sha256} AND l.status = 'active' AND NOT a.is_adult
        ORDER BY l.id`)
      return rows.map(toRef)
    } catch (error) {
      throw dbError('LEARNED_HASH_BY_SHA256', undefined, error)
    }
  },

  /**
   * Nearest active learned entries by pHash Hamming distance, ordered by
   * pHash then dHash distance.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_NEAREST`)
   */
  async findNearest(
    input: FindNearestLearnedInput
  ): Promise<LearnedMatchRow[]> {
    const phash = toSignedInt64(input.phash).toString()
    const dhash = toSignedInt64(input.dhash).toString()
    try {
      const { rows } = await db.execute<NearRow>(sql`
        SELECT * FROM (
          SELECT l.id, l.anime_id, l.source, l.status, l.user_id,
                 bit_count(int8send(l.phash # ${phash}::bigint))::int
                   AS phash_distance,
                 bit_count(int8send(l.dhash # ${dhash}::bigint))::int
                   AS dhash_distance
          FROM image_search_learned_hash l
          JOIN anime a ON a.mal_id = l.anime_id
          WHERE l.status = 'active' AND NOT a.is_adult
        ) t
        WHERE phash_distance <= ${input.maxPhashDistance}
        ORDER BY phash_distance, dhash_distance, id
        LIMIT ${input.limit}`)
      return rows.map((r) => ({
        ...toRef(r),
        phashDistance: r.phash_distance,
        dhashDistance: r.dhash_distance,
      }))
    } catch (error) {
      throw dbError('LEARNED_HASH_NEAREST', undefined, error)
    }
  },

  /**
   * Whether `malId` is a catalog anime that is not adult.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_ANIME_ELIGIBLE`)
   */
  async isEligibleAnime(malId: number): Promise<boolean> {
    try {
      const { rows } = await db.execute(sql`
        SELECT 1 FROM anime WHERE mal_id = ${malId} AND NOT is_adult`)
      return rows.length > 0
    } catch (error) {
      throw dbError('LEARNED_HASH_ANIME_ELIGIBLE', undefined, error)
    }
  },
}
