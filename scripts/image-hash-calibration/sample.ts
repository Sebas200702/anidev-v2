import { sql } from 'drizzle-orm'
import { db } from '../../src/lib/db/client'
import { fromSignedInt64 } from '../../src/lib/image-hash'
import type { Sample } from './types'

type Base = Omit<Sample, 'file'>

interface PosRow extends Record<string, unknown> {
  media_id: number
  anime_id: number
  src: string
  media_type: string
  phash: string
  dhash: string
}

/** Random 'ok' hash rows: all backgrounds/icons, then banners and posters. */
export const samplePositives = async (total: number): Promise<Base[]> => {
  const { rows } = await db.execute<PosRow>(sql`
    WITH ranked AS (
      SELECT m.id AS media_id, m.anime_id, m.src, m.media_type,
             h.phash::text AS phash, h.dhash::text AS dhash,
             row_number() OVER (PARTITION BY m.media_type ORDER BY random()) rn
      FROM anime_media_hash h JOIN anime_media m ON m.id = h.media_id
      JOIN anime a ON a.mal_id = m.anime_id AND NOT a.is_adult
      WHERE h.status = 'ok' AND h.src = m.src)
    SELECT * FROM ranked
    WHERE (media_type = 'poster' AND rn <= ${Math.round(total * 0.62)})
       OR (media_type = 'banner' AND rn <= ${Math.round(total * 0.33)})
       OR (media_type NOT IN ('poster','banner') AND rn <= ${Math.round(total * 0.05)})`)
  return rows.map((r) => ({
    group: 'positive',
    mediaId: r.media_id,
    animeId: r.anime_id,
    src: r.src,
    mediaType: r.media_type,
    phash: fromSignedInt64(BigInt(r.phash)),
    dhash: fromSignedInt64(BigInt(r.dhash)),
  }))
}

interface NegRow extends Record<string, unknown> {
  anime_id: number
  src: string
  media_type: string
}

const neg = (group: string, rows: NegRow[]): Base[] =>
  rows.map((r) => ({
    group,
    mediaId: null,
    animeId: r.anime_id,
    src: r.src,
    mediaType: r.media_type,
    phash: null,
    dhash: null,
  }))

/** Episode thumbnails of anime that have rows in the index (same family). */
export const sampleEpisodeNegatives = async (n: number) => {
  const { rows } = await db.execute<NegRow>(sql`
    SELECT e.anime_id, em.src, 'thumbnail' AS media_type
    FROM episode_media em JOIN episode e ON e.id = em.episode_id
    JOIN anime a ON a.mal_id = e.anime_id AND NOT a.is_adult
    WHERE em.media_type = 'thumbnail' AND e.anime_id IN (
      SELECT DISTINCT anime_id FROM anime_media_hash WHERE status = 'ok')
    ORDER BY random() LIMIT ${n}`)
  return neg('neg-episode', rows)
}

/** Un-hashed catalog images of anime with no indexed row (ids ahead of the backfill). */
export const sampleOtherNegatives = async (n: number) => {
  const { rows } = await db.execute<NegRow>(sql`
    SELECT m.anime_id, m.src, m.media_type FROM anime_media m
    JOIN anime a ON a.mal_id = m.anime_id AND NOT a.is_adult
    LEFT JOIN anime_media_hash h ON h.media_id = m.id
    WHERE h.media_id IS NULL AND m.media_type IN ('poster','banner','background')
      AND m.anime_id NOT IN (SELECT anime_id FROM anime_media_hash)
      -- The backfill walks ids upwards: stay far ahead of it so these rows
      -- are still un-hashed when the run ends.
      AND m.id > (SELECT max(media_id) FROM anime_media_hash) + 60000
    ORDER BY random() LIMIT ${n}`)
  return neg('neg-other', rows)
}

export const indexCount = async () => {
  const { rows } = await db.execute<{ n: string }>(
    sql`SELECT count(*) n FROM anime_media_hash WHERE status = 'ok'`
  )
  return Number(rows[0].n)
}
