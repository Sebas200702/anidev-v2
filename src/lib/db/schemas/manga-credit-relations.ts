/**
 * Manga credit and relation link tables (staff, character, producer, related manga).
 *
 * @module lib/db/schemas/manga-credit-relations
 */
import {
  check,
  index,
  integer,
  primaryKey,
  pgTable,
  text,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

import { character } from '@db/schemas/character'
import { manga } from '@db/schemas/manga'
import { producer } from '@db/schemas/producer'
import { staff } from '@db/schemas/staff'

/**
 * Staff credits (`manga_staff` table): authors, artists, editors, assistants.
 *
 * **Key columns:**
 * - `mangaId`, `staffId`, `role` — composite PK; the same person can hold
 *   two roles on the same work (e.g. author and illustrator).
 */
export const mangaStaff = pgTable(
  'manga_staff',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    staffId: integer('staff_id')
      .notNull()
      .references(() => staff.malId, { onDelete: 'cascade' }),
    role: text('role').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.staffId, t.role] }),
    index('manga_staff_staff_id_idx').on(t.staffId),
  ]
)

/**
 * Character appearances (`manga_character` table) on a printed work.
 *
 * **Key columns:**
 * - `mangaId`, `characterId`, `role` — composite PK.
 */
export const mangaCharacter = pgTable(
  'manga_character',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    characterId: integer('character_id')
      .notNull()
      .references(() => character.malId, { onDelete: 'cascade' }),
    role: text('role').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.characterId, t.role] }),
    index('manga_character_character_id_idx').on(t.characterId),
    check(
      'manga_character_role_check',
      sql`${t.role} IN ('Main', 'Supporting', 'Background')`
    ),
  ]
)

/**
 * Publisher links (`manga_producer` table) between a work and a company.
 *
 * **Key columns:**
 * - `mangaId`, `producerId`, `role` — composite PK; `role` discriminates
 *   `publisher`, `imprint` and `serialization`.
 */
export const mangaProducer = pgTable(
  'manga_producer',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    producerId: integer('producer_id')
      .notNull()
      .references(() => producer.malId, { onDelete: 'cascade' }),
    role: text('role').notNull().default('publisher'),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.producerId, t.role] }),
    index('manga_producer_role_idx').on(t.role, t.producerId),
    index('manga_producer_producer_id_idx').on(t.producerId, t.role),
    // `manga_producer_producer_manga_idx` (`producer_id INCLUDE (manga_id)`,
    // studio and magazine searches) is in migration 0066 only: Drizzle cannot
    // express `INCLUDE`.
  ]
)

/**
 * Related works (`manga_relation` table): adaptations, sequels, side stories.
 *
 * **Key columns:**
 * - `mangaId`, `relatedMangaId`, `relationType` — composite PK.
 * - `relationType` — `ADAPTATION`, `SIDE_STORY`, `PREQUEL`, …
 */
export const mangaRelation = pgTable(
  'manga_relation',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    relatedMangaId: integer('related_manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    relationType: text('relation_type').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.relatedMangaId, t.relationType] }),
    index('manga_relation_related_manga_id_idx').on(t.relatedMangaId),
    check(
      'manga_relation_type_check',
      sql`${t.relationType} IN ('Sequel', 'Prequel', 'Side Story', 'Alternative Setting', 'Alternative Version', 'Parent Story', 'Full Story', 'Spin-off', 'Summary', 'Character', 'Adaptation', 'Other')`
    ),
    check(
      'manga_relation_no_self_check',
      sql`${t.mangaId} <> ${t.relatedMangaId}`
    ),
  ]
)
