/**
 * @module lib/db/schemas/playlist-track
 *
 * Tracks of a playlist (`playlist_track` table). A track appears at most once per playlist (`(playlist_id, music_id)` is the primary key); order is the explicit `position` column, with gaps allowed after removals and dense rewrites on reorder.
 */
import {
  index,
  integer,
  pgTable,
  primaryKey,
  timestamp,
} from 'drizzle-orm/pg-core'
import { music } from '@db/schemas/music'
import { playlist } from '@db/schemas/playlist'

/**
 * A track inside a playlist (`playlist_track` table).
 *
 * **Key columns:**
 * - `playlistId` — FK to {@link playlist.id}; cascade on delete.
 * - `musicId` — FK to {@link music.id}; cascade on delete.
 * - `position` — Zero-based order inside the playlist.
 * - `addedAt` — When the track was added.
 */
export const playlistTrack = pgTable(
  'playlist_track',
  {
    playlistId: integer('playlist_id')
      .notNull()
      .references(() => playlist.id, { onDelete: 'cascade' }),
    musicId: integer('music_id')
      .notNull()
      .references(() => music.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.playlistId, t.musicId] }),
    index('playlist_track_playlist_position_idx').on(t.playlistId, t.position),
  ]
)
