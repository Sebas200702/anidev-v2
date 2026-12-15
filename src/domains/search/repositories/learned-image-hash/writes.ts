/**
 * Write side of the learned image hashes: idempotent upserts, user votes,
 * rejection and hit counting.
 *
 * @module domains/search/repositories/learned-image-hash/writes
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { toSignedInt64 } from '@lib/image-hash'
import {
  LEARNED_CORRECTION_QUORUM,
  type LearnedCorrectionResult,
  type LearnedEntry,
  type LearnedRejectInput,
  type LearnedVoteInput,
} from './types'

/** Conflict target of the unique entry index (NULL user ids compare equal). */
const ENTRY_KEY = sql`(sha256, anime_id, source, (coalesce(user_id, '')))`

/**
 * Inserts an entry. An existing row keeps its status (a rejected entry is
 * never resurrected) unless `reactivate` is set.
 */
async function upsert(entry: LearnedEntry, reactivate: boolean) {
  const phash = toSignedInt64(entry.phash).toString()
  const dhash = toSignedInt64(entry.dhash).toString()
  const capped =
    entry.capAutomatic !== undefined &&
    (entry.source === 'llm' || entry.source === 'trace_moe')
  const guard = capped
    ? sql`WHERE (SELECT count(*) FROM image_search_learned_hash
                 WHERE source IN ('llm', 'trace_moe')) < ${entry.capAutomatic}`
    : sql``
  await db.execute(sql`
    INSERT INTO image_search_learned_hash
      (anime_id, sha256, phash, dhash, source, status, user_id, confidence)
    SELECT ${entry.animeId}::int, ${entry.sha256}, ${phash}::bigint,
           ${dhash}::bigint, ${entry.source}, ${entry.status},
           ${entry.userId ?? null}, ${entry.confidence ?? null}::real
    ${guard}
    ON CONFLICT ${ENTRY_KEY} DO UPDATE SET
      updated_at = now(),
      status = ${reactivate ? sql`excluded.status` : sql`image_search_learned_hash.status`}`)
}

/** Mutations used by write-back and feedback. */
export const learnedWrites = {
  /**
   * Idempotent upsert; never changes the status of an existing row.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_RECORD`)
   */
  async record(entry: LearnedEntry): Promise<void> {
    try {
      await upsert(entry, false)
    } catch (error) {
      throw dbError('LEARNED_HASH_RECORD', undefined, error)
    }
  },

  /**
   * Stores a `user_confirmed` entry as `active` (also when the user had
   * rejected it before).
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_CONFIRM`)
   */
  async confirm(input: LearnedVoteInput): Promise<void> {
    try {
      await upsert(
        { ...input, source: 'user_confirmed', status: 'active' },
        true
      )
    } catch (error) {
      throw dbError('LEARNED_HASH_CONFIRM', undefined, error)
    }
  },

  /**
   * Stores a `user_corrected` vote as `pending` and activates every pending
   * vote for the same image and anime once
   * {@link LEARNED_CORRECTION_QUORUM} distinct users agree.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_CORRECT`)
   */
  async correct(input: LearnedVoteInput): Promise<LearnedCorrectionResult> {
    try {
      await upsert(
        { ...input, source: 'user_corrected', status: 'pending' },
        false
      )
      const { rows } = await db.execute(sql`
        UPDATE image_search_learned_hash SET status = 'active', updated_at = now()
        WHERE sha256 = ${input.sha256} AND anime_id = ${input.animeId}
          AND source = 'user_corrected' AND status = 'pending'
          AND (SELECT count(DISTINCT user_id) FROM image_search_learned_hash
               WHERE sha256 = ${input.sha256} AND anime_id = ${input.animeId}
                 AND source = 'user_corrected' AND status <> 'rejected'
              ) >= ${LEARNED_CORRECTION_QUORUM}
        RETURNING id`)
      return { activated: rows.length > 0 }
    } catch (error) {
      throw dbError('LEARNED_HASH_CORRECT', undefined, error)
    }
  },

  /**
   * Disables the automatic (`llm` / `trace_moe`) entries for `animeId` whose
   * image is the same SHA-256 or perceptually within the given distances.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_REJECT`)
   */
  async reject(input: LearnedRejectInput): Promise<void> {
    const phash = toSignedInt64(input.phash).toString()
    const dhash = toSignedInt64(input.dhash).toString()
    try {
      await db.execute(sql`
        UPDATE image_search_learned_hash SET status = 'rejected', updated_at = now()
        WHERE anime_id = ${input.animeId}
          AND source IN ('llm', 'trace_moe') AND status <> 'rejected'
          AND (sha256 = ${input.sha256}
            OR (bit_count(int8send(phash # ${phash}::bigint)) <= ${input.maxPhashDistance}
            AND bit_count(int8send(dhash # ${dhash}::bigint)) <= ${input.maxDhashDistance}))`)
    } catch (error) {
      throw dbError('LEARNED_HASH_REJECT', undefined, error)
    }
  },

  /**
   * Counts one more served answer for an entry.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_HIT`)
   */
  async incrementHit(id: number): Promise<void> {
    try {
      await db.execute(sql`
        UPDATE image_search_learned_hash SET hit_count = hit_count + 1
        WHERE id = ${id}`)
    } catch (error) {
      throw dbError('LEARNED_HASH_HIT', undefined, error)
    }
  },
}
