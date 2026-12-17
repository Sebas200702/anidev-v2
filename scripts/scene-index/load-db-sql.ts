/**
 * Postgres side of the scene-frame loader: what is loaded, the stored hashes
 * for the shared-frame pass, deletes and idempotent bulk inserts.
 *
 * @module scripts/scene-index/load-db-sql
 */
import type { Client } from 'pg'
import type { ExistingColumns } from './load-plan'
import { episodeKey } from './load-plan'
import type { LoadedFrame } from './load-episodes'

const PAGE = 200_000
/** Rows per `INSERT ... unnest` statement. */
const INSERT_ROWS = 20_000

/** `anime_id:episode` of every episode that has frames in `scene_frame`. */
export const loadedEpisodes = async (c: Client): Promise<Set<string>> => {
  const { rows } = await c.query(
    'SELECT anime_id, episode FROM scene_frame GROUP BY anime_id, episode'
  )
  return new Set(rows.map((r) => episodeKey(r.anime_id, r.episode)))
}

/** Which of `ids` exist in the `anime` table (the FK of `scene_frame`). */
export const knownAnimeIds = async (
  c: Client,
  ids: number[]
): Promise<Set<number>> => {
  const { rows } = await c.query(
    'SELECT mal_id FROM anime WHERE mal_id = ANY($1::int[])',
    [ids]
  )
  return new Set(rows.map((r) => r.mal_id as number))
}

const unsigned = (v: string): bigint => BigInt.asUintN(64, BigInt(v))

/** Hash columns of every stored row (keyset pages by id). */
export const storedColumns = async (c: Client): Promise<ExistingColumns> => {
  const out: ExistingColumns = { ids: [], animeIds: [], phash: [], dhash: [] }
  let last = 0
  for (;;) {
    const { rows } = await c.query(
      `SELECT id, anime_id, phash, dhash FROM scene_frame
       WHERE id > $1 ORDER BY id LIMIT ${PAGE}`,
      [last]
    )
    for (const r of rows) {
      out.ids.push(Number(r.id))
      out.animeIds.push(r.anime_id)
      out.phash.push(unsigned(r.phash))
      out.dhash.push(unsigned(r.dhash))
    }
    if (rows.length < PAGE) return out
    last = Number(rows[rows.length - 1].id)
  }
}

export const deleteFrames = async (c: Client, ids: number[]): Promise<void> => {
  for (let at = 0; at < ids.length; at += PAGE)
    await c.query('DELETE FROM scene_frame WHERE id = ANY($1::bigint[])', [
      ids.slice(at, at + PAGE),
    ])
}

const signed = (h: bigint) => BigInt.asIntN(64, h).toString()

/**
 * Inserts frames, skipping rows already present (unique anime + episode +
 * time). Returns the rows actually inserted.
 */
export const insertFrames = async (
  c: Client,
  frames: readonly LoadedFrame[]
): Promise<number> => {
  let inserted = 0
  for (let at = 0; at < frames.length; at += INSERT_ROWS) {
    const part = frames.slice(at, at + INSERT_ROWS)
    const res = await c.query(
      `INSERT INTO scene_frame (anime_id, episode, pts_ms, phash, dhash, source, segment)
       SELECT * FROM unnest($1::int[], $2::int[], $3::int[], $4::bigint[],
                            $5::bigint[], $6::text[], $7::text[])
       ON CONFLICT DO NOTHING`,
      [
        part.map((f) => f.animeId),
        part.map((f) => f.episode),
        part.map((f) => f.ptsMs),
        part.map((f) => signed(f.phash)),
        part.map((f) => signed(f.dhash)),
        part.map((f) => f.source),
        part.map((f) => f.segment),
      ]
    )
    inserted += res.rowCount ?? 0
  }
  return inserted
}
