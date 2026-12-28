/**
 * Nearest catalog image per anime (S24): the smallest pHash + dHash Hamming
 * distance from any query hash variant to any hashed image of each anime.
 *
 * @module domains/search/repositories/image-hash/nearest-per-anime
 */
import { db } from '@db/client'
import { UNSAFE_ARTWORK_SRC_PATTERN } from '@media/utils/unsafe-artwork'
import { toSignedInt64 } from '@lib/image-hash'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { PERCEPTUAL_EXCLUDED_MEDIA_TYPES } from './excluded-media-types'
import type { NearestPerAnimeRow, QueryHashPair } from './types'

interface Row extends Record<string, unknown> {
  anime_id: number
  media_id: number
  src: string
  phash_distance: number
  dhash_distance: number
}

/**
 * For each anime in `animeIds`, the hashed image closest to any of `pairs`
 * (ordered by combined distance, then media id). Adult anime and icon /
 * clearart / clearlogo rows are skipped; anime without hashed images are
 * absent.
 *
 * @throws {InfraError} On database failure (`IMAGE_HASH_NEAREST_PER_ANIME`)
 */
export async function findNearestPerAnime(
  animeIds: number[],
  pairs: QueryHashPair[]
): Promise<NearestPerAnimeRow[]> {
  if (animeIds.length === 0 || pairs.length === 0) return []
  const values = sql.join(
    pairs.map(
      (p) =>
        sql`(${toSignedInt64(p.phash).toString()}::bigint, ${toSignedInt64(p.dhash).toString()}::bigint)`
    ),
    sql`, `
  )
  try {
    const { rows } = await db.execute<Row>(sql`
      SELECT DISTINCT ON (m.anime_id)
             m.anime_id, m.id AS media_id, m.src,
             bit_count(int8send(h.phash # q.p))::int AS phash_distance,
             bit_count(int8send(h.dhash # q.d))::int AS dhash_distance
      FROM anime_media_hash h
      JOIN anime_media m ON m.id = h.media_id
      JOIN anime a ON a.mal_id = m.anime_id
      CROSS JOIN (VALUES ${values}) AS q(p, d)
      WHERE h.status = 'ok' AND NOT a.is_adult
        AND m.src !~ ${UNSAFE_ARTWORK_SRC_PATTERN}
        AND m.anime_id IN (${sql.join(
          animeIds.map((id) => sql`${id}`),
          sql`, `
        )})
        AND m.media_type NOT IN (${sql.join(
          PERCEPTUAL_EXCLUDED_MEDIA_TYPES.map((t) => sql`${t}`),
          sql`, `
        )})
      ORDER BY m.anime_id,
               bit_count(int8send(h.phash # q.p))
                 + bit_count(int8send(h.dhash # q.d)),
               m.id`)
    return rows.map((r) => ({
      animeId: r.anime_id,
      mediaId: r.media_id,
      src: r.src,
      phashDistance: r.phash_distance,
      dhashDistance: r.dhash_distance,
    }))
  } catch (error) {
    throw dbError('IMAGE_HASH_NEAREST_PER_ANIME', undefined, error)
  }
}
