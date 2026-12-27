/**
 * @module lib/db/schemas/person-tmdb
 *
 * TMDB metadata of a staff member, kept apart from `staff`.
 *
 * @remarks
 * TMDB's terms limit caching to 6 months and forbid AI use. Only the
 * `person-tmdb` repository of the people domain reads this table, only rows
 * younger than 180 days, and only for the staff and artist pages. Its values
 * are never copied into `staff`, `artist` or `character`, a search index or an
 * AI tool.
 */
import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { staff } from '@db/schemas/staff'

/** One TMDB person per staff member (`person_tmdb` table). */
export const personTmdb = pgTable(
  'person_tmdb',
  {
    staffId: integer('staff_id')
      .primaryKey()
      .references(() => staff.malId, { onDelete: 'cascade' }),
    tmdbId: integer('tmdb_id'),
    imdbId: text('imdb_id'),
    birthday: text('birthday'),
    deathday: text('deathday'),
    birthplace: text('birthplace'),
    gender: text('gender'),
    aliases: text('aliases').array(),
    homepage: text('homepage'),
    biography: text('biography'),
    fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('person_tmdb_fetched_at_idx').on(t.fetchedAt)]
)
