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
import { upsert, vote } from './upsert'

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
      return await vote(input, 'user_corrected')
    } catch (error) {
      throw dbError('LEARNED_HASH_CORRECT', undefined, error)
    }
  },

  /**
   * Stores a user's pick on a multi-anime answer as a `pending`
   * `user_confirmed` vote (S20); it is served (tier 0) only once
   * {@link LEARNED_CORRECTION_QUORUM} distinct users picked the same anime
   * for the same image. Pending rows are never read by the hash layer.
   *
   * @throws {InfraError} On database failure (operation `LEARNED_HASH_PICK`)
   */
  async pick(input: LearnedVoteInput): Promise<LearnedCorrectionResult> {
    try {
      return await vote(input, 'user_confirmed')
    } catch (error) {
      throw dbError('LEARNED_HASH_PICK', undefined, error)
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
