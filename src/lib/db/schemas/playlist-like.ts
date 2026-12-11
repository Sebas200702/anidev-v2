/**
 * @module lib/db/schemas/playlist-like
 *
 * Likes on shared playlists (`playlist_like` table); the composite primary key makes a like idempotent.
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
import { playlist } from '@db/schemas/playlist'

/**
 * A user's like on a published playlist (`playlist_like` table).
 *
 * **Key columns:** `playlistId` (cascade), `userId` (cascade), `createdAt`;
 * primary key `(playlist_id, user_id)` makes a like idempotent.
 */
export const playlistLike = pgTable(
  'playlist_like',
  {
    playlistId: integer('playlist_id')
      .notNull()
      .references(() => playlist.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.playlistId, t.userId] }),
    index('playlist_like_user_id_idx').on(t.userId),
  ]
)
