/**
 * Postgres side of the crowd verifier (S29): neighbours for the shared-frame
 * filter and the idempotent insert into `scene_frame`.
 *
 * @module scripts/scene-index/crowd-sql
 */
import type { CrowdRow, Queryable } from './crowd-types'

const signed = (h: bigint) => BigInt.asIntN(64, h).toString()

/**
 * Indexes of the frames that have a stored frame of ANOTHER anime within
 * combined Hamming `radius` (<= 7). Each band lookup joins on one 16-bit
 * band (btree) and the distance is computed inside Postgres, so only the
 * matching indexes travel back.
 */
export const sharedFrameIndexes = async (
  q: Queryable,
  animeId: number,
  frames: readonly { phash: bigint; dhash: bigint }[],
  radius: number
): Promise<Set<number>> => {
  const shared = new Set<number>()
  const p = frames.map((f) => signed(f.phash))
  const d = frames.map((f) => signed(f.dhash))
  for (let i = 0; i < 8; i++) {
    const src = i < 4 ? 'q.p' : 'q.d'
    const { rows } = await q.query(
      `SELECT DISTINCT q.i::int AS i
       FROM unnest($2::bigint[], $3::bigint[]) WITH ORDINALITY AS q(p, d, i)
       JOIN scene_frame f
         ON f.b${i} = ((((${src} >> ${(i % 4) * 16}) & 65535) - 32768)::smallint)
       WHERE f.anime_id <> $1
         AND bit_count((f.phash # q.p)::bit(64))
           + bit_count((f.dhash # q.d)::bit(64)) <= $4`,
      [animeId, p, d, radius]
    )
    for (const r of rows) shared.add(Number(r.i) - 1)
  }
  return shared
}

/**
 * Inserts crowd frames (`segment` null). Idempotent: the unique key
 * anime + episode + time makes a replayed batch insert nothing. Returns the
 * rows actually inserted.
 */
export const insertCrowdFrames = async (
  q: Queryable,
  rows: readonly CrowdRow[]
): Promise<number> => {
  if (rows.length === 0) return 0
  const res = await q.query(
    `INSERT INTO scene_frame (anime_id, episode, pts_ms, phash, dhash, source, segment)
     SELECT *, NULL FROM unnest($1::int[], $2::int[], $3::int[], $4::bigint[],
                                $5::bigint[], $6::text[])
     ON CONFLICT DO NOTHING`,
    [
      rows.map((r) => r.animeId),
      rows.map((r) => r.episode),
      rows.map((r) => r.ptsMs),
      rows.map((r) => signed(r.phash)),
      rows.map((r) => signed(r.dhash)),
      rows.map((r) => r.source),
    ]
  )
  return res.rowCount ?? 0
}
