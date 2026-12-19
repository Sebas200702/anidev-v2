/**
 * @module lib/db/schemas/anime-entity-relations
 *
 * Junction tables linking anime to entities: staff, music, characters, related anime, and
 * producers. Composite primary keys prevent duplicate links while allowing multiple roles
 * (e.g. same staff with different `role` strings on {@link animeStaff}).
 *
 * @see {@link module:lib/db/schemas/character} for character entities
 * @see {@link module:lib/db/schemas/staff} for staff entities
 * @see {@link module:lib/db/schemas/anime-relations} for the aggregating re-export
 */
import { anime } from '@db/schemas/anime'
import { music } from '@db/schemas/music'
import { staff } from '@db/schemas/staff'

import { index, integer, primaryKey, pgTable, text } from 'drizzle-orm/pg-core'

/**
 * Staff credits (`anime_staff` table) attached to an anime with role metadata.
 *
 * **Key columns:**
 * - `animeId`, `staffId`, `role` — composite PK; allows duplicate staff with different roles.
 * - `role` — Free-text credit (Director, Series Composition, etc.).
 */
export const animeStaff = pgTable(
  'anime_staff',
  {
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    staffId: integer('staff_id')
      .notNull()
      .references(() => staff.malId, { onDelete: 'cascade' }),
    role: text('role').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.animeId, t.staffId, t.role] }),
    index('anime_staff_staff_id_idx').on(t.staffId),
  ]
)

/**
 * Theme or soundtrack track links (`anime_music` table) between anime and music.
 *
 * **Key columns:** `animeId`, `musicId` — composite primary key.
 * - `sequence` — Theme number within its {@link music.type} (`1` = OP1/ED1).
 *   MAL publishes it and it is what lets the UI order OP1 before OP2.
 * - `episodes` — Episode range the theme covers as published by MAL (`1-30`,
 *   `13-`). It belongs to the anime↔track link, not to the track: the same song
 *   reused in a sequel can cover a different range.
 */
export const animeMusic = pgTable(
  'anime_music',
  {
    animeId: integer('anime_id')
      .references(() => anime.malId, { onDelete: 'cascade' })
      .notNull(),
    musicId: integer('music_id')
      .references(() => music.id, { onDelete: 'cascade' })
      .notNull(),
    sequence: integer('sequence'),
    episodes: text('episodes'),
  },
  (t) => [
    primaryKey({ columns: [t.animeId, t.musicId] }),
    index('anime_music_music_id_idx').on(t.musicId),
  ]
)

export {
  animeCharacter,
  animeRelatedAnime,
  animeProducer,
} from './anime-credit-relations'
