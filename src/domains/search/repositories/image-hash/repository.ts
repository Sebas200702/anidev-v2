/**
 * Hash lookups over `anime_media_hash` (exact SHA-256, exact source URL,
 * Hamming-nearest pHash). Adult anime are always excluded; perceptual
 * matching also skips `PERCEPTUAL_EXCLUDED_MEDIA_TYPES`.
 *
 * @module domains/search/repositories/image-hash/repository
 */
import { db } from '@db/client'
import { UNSAFE_ARTWORK_SRC_PATTERN } from '@media/utils/unsafe-artwork'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import { toSignedInt64 } from '@lib/image-hash'
import { PERCEPTUAL_EXCLUDED_MEDIA_TYPES } from './excluded-media-types'
import { findNearestPerAnime } from './nearest-per-anime'
import type { FindNearestInput, HashMatchRow, HashMediaRef } from './types'

interface RefRow extends Record<string, unknown> {
  media_id: number
  anime_id: number
  media_type: string
}

interface NearRow extends RefRow {
  phash_distance: number
  dhash_distance: number
}

const toRef = (r: RefRow): HashMediaRef => ({
  mediaId: r.media_id,
  animeId: r.anime_id,
  mediaType: r.media_type,
})

/** Repository for hash-based image-search lookups. */
export const imageHashRepository = {
  /** Nearest hashed image per anime (S24); see {@link findNearestPerAnime}. */
  findNearestPerAnime,

  /**
   * Catalog images whose raw bytes hash to `sha256`.
   *
   * @throws {InfraError} On database failure (operation `IMAGE_HASH_BY_SHA256`)
   */
  async findBySha256(sha256: string): Promise<HashMediaRef[]> {
    try {
      const { rows } = await db.execute<RefRow>(sql`
        SELECT m.id AS media_id, m.anime_id, m.media_type
        FROM anime_media_hash h
        JOIN anime_media m ON m.id = h.media_id
        JOIN anime a ON a.mal_id = m.anime_id
        WHERE h.sha256 = ${sha256} AND h.status = 'ok' AND NOT a.is_adult AND m.src !~ ${UNSAFE_ARTWORK_SRC_PATTERN}
        ORDER BY m.id`)
      return rows.map(toRef)
    } catch (error) {
      throw dbError('IMAGE_HASH_BY_SHA256', undefined, error)
    }
  },

  /**
   * Catalog images whose `anime_media.src` equals `url` exactly. Does not
   * need the hash table.
   *
   * @throws {InfraError} On database failure (operation `IMAGE_HASH_BY_SRC`)
   */
  async findBySrc(url: string): Promise<HashMediaRef[]> {
    try {
      const { rows } = await db.execute<RefRow>(sql`
        SELECT m.id AS media_id, m.anime_id, m.media_type
        FROM anime_media m
        JOIN anime a ON a.mal_id = m.anime_id
        WHERE m.src = ${url} AND NOT a.is_adult AND m.src !~ ${UNSAFE_ARTWORK_SRC_PATTERN}
        ORDER BY m.id`)
      return rows.map(toRef)
    } catch (error) {
      throw dbError('IMAGE_HASH_BY_SRC', undefined, error)
    }
  },

  /**
   * Nearest catalog images by pHash Hamming distance (full scan), ordered by
   * pHash then dHash distance. Skips icon / clearart / clearlogo rows.
   *
   * @throws {InfraError} On database failure (operation `IMAGE_HASH_NEAREST`)
   */
  async findNearest(input: FindNearestInput): Promise<HashMatchRow[]> {
    const phash = toSignedInt64(input.phash).toString()
    const dhash = toSignedInt64(input.dhash).toString()
    try {
      const { rows } = await db.execute<NearRow>(sql`
        SELECT * FROM (
          SELECT m.id AS media_id, m.anime_id, m.media_type,
                 bit_count(int8send(h.phash # ${phash}::bigint))::int
                   AS phash_distance,
                 bit_count(int8send(h.dhash # ${dhash}::bigint))::int
                   AS dhash_distance
          FROM anime_media_hash h
          JOIN anime_media m ON m.id = h.media_id
          JOIN anime a ON a.mal_id = m.anime_id
          WHERE h.status = 'ok' AND NOT a.is_adult AND m.src !~ ${UNSAFE_ARTWORK_SRC_PATTERN}
            AND m.media_type NOT IN (${sql.join(
              PERCEPTUAL_EXCLUDED_MEDIA_TYPES.map((t) => sql`${t}`),
              sql`, `
            )})
        ) t
        WHERE phash_distance <= ${input.maxPhashDistance}
        ORDER BY phash_distance, dhash_distance, media_id
        LIMIT ${input.limit}`)
      return rows.map((r) => ({
        ...toRef(r),
        phashDistance: r.phash_distance,
        dhashDistance: r.dhash_distance,
      }))
    } catch (error) {
      throw dbError('IMAGE_HASH_NEAREST', undefined, error)
    }
  },
}
