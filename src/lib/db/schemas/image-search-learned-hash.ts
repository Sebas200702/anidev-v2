/**
 * @module lib/db/schemas/image-search-learned-hash
 *
 * Learned memory of the image search (S14): hashes of query images paired with
 * the anime a confident cascade layer or a user resolved them to. The hash
 * layer reads it next to `anime_media_hash`.
 *
 * @remarks
 * `phash`/`dhash` are unsigned 64-bit values stored as signed `bigint`
 * (`toSignedInt64`). `source` is `llm | trace_moe | user_confirmed |
 * user_corrected`; `status` is `active | rejected | pending` (a correction
 * stays `pending` until two distinct users agree).
 *
 * @see {@link module:lib/db/schemas/anime-media-hash} for the catalog hashes
 */
import {
  bigint,
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { anime } from '@db/schemas/anime'
import { user } from '@db/schemas/auth-schema'

/** Learned hash row (`image_search_learned_hash` table). */
export const imageSearchLearnedHash = pgTable(
  'image_search_learned_hash',
  {
    id: serial('id').primaryKey(),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    /** Lowercase hex SHA-256 of the raw query bytes. */
    sha256: text('sha256').notNull(),
    phash: bigint('phash', { mode: 'bigint' }).notNull(),
    dhash: bigint('dhash', { mode: 'bigint' }).notNull(),
    source: text('source').notNull(),
    status: text('status').notNull(),
    /** Submitting user (user sources only). */
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
    confidence: real('confidence'),
    hitCount: integer('hit_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('image_search_learned_hash_sha256_idx').on(t.sha256),
    // NULL user ids (automatic sources) compare equal so they upsert too.
    uniqueIndex('image_search_learned_hash_entry_unique').on(
      t.sha256,
      t.animeId,
      t.source,
      sql`coalesce(${t.userId}, '')`
    ),
  ]
)
