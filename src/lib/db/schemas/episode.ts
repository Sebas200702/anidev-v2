/**
 * @module lib/db/schemas/episode
 *
 * Episode-level metadata for anime series. Scoped to a parent anime via FK.
 *
 * @remarks
 * Episode numbers are unique per anime (`episode_anime_number_unique`).
 * Duration and aired fields are stored as text to preserve upstream
 * formatting. Streaming sources and subtitles are not stored: the scraper
 * resolves them on demand and the streaming domain caches them for a day.
 *
 * @see {@link module:lib/db/schemas/anime} for parent series
 * @see {@link module:lib/db/schemas/episode-media} for episode thumbnails
 */
import {
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { anime } from '@db/schemas/anime'

/**
 * Episode record (`episode` table) scoped to a parent anime series.
 *
 * **Key columns:**
 * - `id` — Surrogate primary key (auto-increment).
 * - `animeId` — FK to {@link anime.malId}; cascade on delete.
 * - `number` — Episode index within series; unique per anime.
 * - `title` — Episode title (required).
 * - `synopsis` / `duration` / `aired` — Optional descriptive metadata.
 */
export const episode = pgTable(
  'episode',
  {
    id: serial('id').primaryKey(),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    synopsis: text('synopsis'),
    duration: text('duration'),
    aired: text('aired'),
    number: integer('number').notNull(),
  },
  (t) => [uniqueIndex('episode_anime_number_unique').on(t.animeId, t.number)]
)
