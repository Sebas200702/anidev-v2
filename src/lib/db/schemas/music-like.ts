/**
 * @module lib/db/schemas/music-like
 *
 * Likes on songs (`music_like` table); the composite primary key makes a like
 * idempotent and lets the like count of a song be read from the key index.
 */
import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'
import { music } from '@db/schemas/music'

/**
 * A user's like on a song (`music_like` table).
 *
 * **Key columns:** `musicId` (cascade), `userId` (cascade), `createdAt`;
 * primary key `(music_id, user_id)` makes a like idempotent.
 */
export const musicLike = pgTable(
  'music_like',
  {
    musicId: integer('music_id')
      .notNull()
      .references(() => music.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.musicId, t.userId] }),
    index('music_like_user_id_idx').on(t.userId),
  ]
)
