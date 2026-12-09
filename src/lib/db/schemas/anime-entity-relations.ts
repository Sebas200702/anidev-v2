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
import { character } from '@db/schemas/character'
import { producer } from '@db/schemas/producer'
import { staff } from '@db/schemas/staff'

import {
  check,
  index,
  integer,
  primaryKey,
  pgTable,
  text,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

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

/**
 * Character appearances (`anime_character` table) on an anime with role metadata.
 *
 * **Key columns:**
 * - `animeId`, `characterId`, `role` — composite PK.
 * - `role` — Main, Supporting, etc.
 */
export const animeCharacter = pgTable(
  'anime_character',
  {
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    characterId: integer('character_id')
      .notNull()
      .references(() => character.malId, { onDelete: 'cascade' }),
    role: text('role').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.animeId, t.characterId, t.role] }),
    index('anime_character_character_id_idx').on(t.characterId),
    check(
      'anime_character_role_check',
      sql`${t.role} IN ('Main', 'Supporting', 'Background')`
    ),
  ]
)

/**
 * Related anime entries (`anime_relation` table) with relation type metadata.
 *
 * **Key columns:**
 * - `animeId`, `relatedAnimeId`, `relationType` — composite PK.
 * - `relationType` — Sequel, Prequel, Side story, etc.
 */
export const animeRelatedAnime = pgTable(
  'anime_relation',
  {
    animeId: integer('anime_id')
      .references(() => anime.malId, { onDelete: 'cascade' })
      .notNull(),
    relationType: text('relation_type').notNull(),
    relatedAnimeId: integer('related_anime_id')
      .references(() => anime.malId, { onDelete: 'cascade' })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.animeId, t.relatedAnimeId, t.relationType] }),
    index('anime_relation_related_anime_id_idx').on(t.relatedAnimeId),
    check(
      'anime_relation_type_check',
      sql`${t.relationType} IN ('Sequel', 'Prequel', 'Side Story', 'Alternative Setting', 'Alternative Version', 'Parent Story', 'Full Story', 'Spin-off', 'Summary', 'Character', 'Adaptation', 'Other')`
    ),
    check(
      'anime_relation_no_self_check',
      sql`${t.animeId} <> ${t.relatedAnimeId}`
    ),
  ]
)

/**
 * Production company links (`anime_producer` table) between anime and producers.
 *
 * **Key columns:** `animeId`, `producerId`, `role` — composite primary key.
 * `role` discriminates animation studios (`studio`), licensors and production
 * committees (`licensor`) and generic producers (`producer`), so the same company
 * can appear twice under different roles.
 */
export const animeProducer = pgTable(
  'anime_producer',
  {
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    producerId: integer('producer_id')
      .notNull()
      .references(() => producer.malId, { onDelete: 'cascade' }),
    role: text('role').notNull().default('producer'),
  },
  (t) => [
    primaryKey({ columns: [t.animeId, t.producerId, t.role] }),
    index('anime_producer_role_idx').on(t.role, t.producerId),
    index('anime_producer_producer_id_idx').on(t.producerId, t.role),
  ]
)
