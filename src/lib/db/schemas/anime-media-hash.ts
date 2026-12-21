/**
 * @module lib/db/schemas/anime-media-hash
 *
 * Perceptual and binary hashes of `anime_media` images, used by the image
 * search hash layer (exact SHA-256 match, Hamming-distance pHash/dHash match).
 *
 * @remarks
 * `phash`/`dhash` are unsigned 64-bit values stored as signed `bigint`
 * (`toSignedInt64`). `src` records the URL that was hashed so rows whose
 * `anime_media.src` changed can be re-hashed. No index on the perceptual
 * columns yet: the scan cost is measured first.
 *
 * @see {@link module:lib/db/schemas/anime-media} for the parent row
 */
import {
  bigint,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { anime } from '@db/schemas/anime'
import { animeMedia } from '@db/schemas/anime-media'

/**
 * Hash row (`anime_media_hash` table) for one `anime_media` image.
 *
 * - `mediaId` — PK and FK to {@link animeMedia.id}; cascade on delete.
 * - `animeId` — denormalized FK to {@link anime.malId} for the adult filter.
 * - `status` — `ok` or `failed`; hashes are null when failed.
 */
export const animeMediaHash = pgTable(
  'anime_media_hash',
  {
    mediaId: integer('media_id')
      .primaryKey()
      .references(() => animeMedia.id, { onDelete: 'cascade' }),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    /** URL that was hashed. */
    src: text('src').notNull(),
    status: text('status').notNull(),
    error: text('error'),
    /** Lowercase hex SHA-256 of the raw downloaded bytes. */
    sha256: text('sha256'),
    phash: bigint('phash', { mode: 'bigint' }),
    dhash: bigint('dhash', { mode: 'bigint' }),
    byteSize: integer('byte_size'),
    hashVersion: smallint('hash_version').notNull(),
    hashedAt: timestamp('hashed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('anime_media_hash_sha256_idx').on(t.sha256)]
)
