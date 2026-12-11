/**
 * @module lib/db/schemas/music-play
 *
 * Append-only log of track plays (`music_play` table). Feeds the "popular"
 * system playlist and the per-user "For you" recommendation. Anonymous plays
 * are allowed (`user_id` is null).
 */
import {
  bigserial,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { user } from '@db/schemas/auth-schema'
import { music } from '@db/schemas/music'

/**
 * One play of a track (`music_play` table); rows are only ever inserted.
 *
 * **Key columns:**
 * - `musicId` — FK to {@link music.id}; cascade on delete.
 * - `userId` — Nullable FK to {@link user.id}; cascade on delete.
 * - `playedAt` — When the play was recorded.
 * - `source` — `full` (the player) or `preview` (30 s try-before-play).
 */
export const musicPlay = pgTable(
  'music_play',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    musicId: integer('music_id')
      .notNull()
      .references(() => music.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
    playedAt: timestamp('played_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    source: text('source').notNull().default('full'),
  },
  (t) => [
    check('music_play_source_check', sql`${t.source} IN ('full', 'preview')`),
    index('music_play_music_played_idx').on(t.musicId, t.playedAt),
    index('music_play_played_idx').on(t.playedAt),
    index('music_play_user_played_idx').on(t.userId, t.playedAt),
  ]
)
