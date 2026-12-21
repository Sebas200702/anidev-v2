/**
 * Shared SQL of the learned-hash writes: idempotent upsert and the
 * distinct-user quorum vote.
 *
 * @module domains/search/repositories/learned-image-hash/upsert
 */
import { db } from '@db/client'
import { toSignedInt64 } from '@lib/image-hash'
import { sql } from 'drizzle-orm'
import {
  LEARNED_CORRECTION_QUORUM,
  type LearnedCorrectionResult,
  type LearnedEntry,
  type LearnedVoteInput,
} from './types'

/** Conflict target of the unique entry index (NULL user ids compare equal). */
const ENTRY_KEY = sql`(sha256, anime_id, source, (coalesce(user_id, '')))`

/**
 * Inserts an entry. An existing row keeps its status (a rejected entry is
 * never resurrected) unless `reactivate` is set.
 */
export async function upsert(entry: LearnedEntry, reactivate: boolean) {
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

/** Pending vote of `source`, activated once the quorum of distinct users agree. */
export async function vote(
  input: LearnedVoteInput,
  source: 'user_corrected' | 'user_confirmed'
): Promise<LearnedCorrectionResult> {
  await upsert({ ...input, source, status: 'pending' }, false)
  await db.execute(sql`
    UPDATE image_search_learned_hash SET status = 'active', updated_at = now()
    WHERE sha256 = ${input.sha256} AND anime_id = ${input.animeId}
      AND source = ${source} AND status = 'pending'
      AND (SELECT count(DISTINCT user_id) FROM image_search_learned_hash
           WHERE sha256 = ${input.sha256} AND anime_id = ${input.animeId}
             AND source = ${source} AND status <> 'rejected'
          ) >= ${LEARNED_CORRECTION_QUORUM}`)
  // Read the caller's own row: a concurrent caller may have activated it first.
  const { rows } = await db.execute(sql`
    SELECT 1 FROM image_search_learned_hash
    WHERE sha256 = ${input.sha256} AND anime_id = ${input.animeId}
      AND source = ${source} AND coalesce(user_id, '') = ${input.userId ?? ''}
      AND status = 'active'`)
  return { activated: rows.length > 0 }
}
