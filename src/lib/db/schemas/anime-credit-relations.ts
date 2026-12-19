/**
 * Anime character, related-anime and producer link tables.
 *
 * @module lib/db/schemas/anime-credit-relations
 */
import { anime } from '@db/schemas/anime'
import { character } from '@db/schemas/character'
import { producer } from '@db/schemas/producer'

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
