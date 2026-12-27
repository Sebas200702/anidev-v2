/**
 * @module lib/db/schemas/artist
 *
 * Music artist catalog with optional cross-reference to staff profiles when
 * the performer also exists in the MAL staff database (e.g. voice actors who
 * also perform theme songs).
 *
 * @remarks
 * Artist names are unique (`artist_name_unique`). `malId` is optional and links
 * to {@link module:lib/db/schemas/staff} when the artist maps to a staff row.
 *
 * @see {@link module:lib/db/schemas/music-relations} for music ↔ artist credits
 * @see {@link module:lib/db/schemas/staff} for optional staff linkage
 */
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  check,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { staff } from '@db/schemas/staff'
import { searchFoldIndex } from './search-fold-index'

/**
 * Music artist record (`artist` table) with optional staff cross-reference.
 *
 * **Key columns:**
 * - `id` — Surrogate primary key (auto-increment).
 * - `name` — Display name; globally unique.
 * - `malId` — Optional FK to {@link staff.malId} when artist maps to staff.
 * - `mergedInto` — Set on a duplicate row: the artist kept in its place. The
 *   row is never deleted; lists hide it and its page redirects. No chains.
 */
export const artist = pgTable(
  'artist',
  {
    id: serial('id').primaryKey(),

    name: text('name').notNull(),

    malId: integer('mal_id').references(() => staff.malId, {
      onDelete: 'set null',
    }),
    /** `person` or `group`. */
    kind: text('kind'),
    country: text('country'),
    /** Partial date text, in the formats of `character.birthday`. */
    birthday: text('birthday'),
    formedDate: date('formed_date'),
    /** How much of `formedDate` is known: `year`, `month` or `day`. */
    formedPrecision: text('formed_precision'),
    nameNative: text('name_native'),
    /** The artist's own biography, and the page it was taken from. */
    about: text('about'),
    aboutUrl: text('about_url'),
    /** Partial date text, in the formats of `character.birthday`. */
    deathDate: text('death_date'),
    /** First and last year of activity. */
    activeFrom: integer('active_from'),
    activeTo: integer('active_to'),
    mergedInto: integer('merged_into').references(
      (): AnyPgColumn => artist.id,
      { onDelete: 'set null' }
    ),
  },
  (t) => [
    uniqueIndex('artist_name_unique').on(t.name),
    index('artist_mal_id_idx').on(t.malId),
    searchFoldIndex('artist_name_fold_trgm_idx', t.name),
    index('artist_merged_into_idx')
      .on(t.mergedInto)
      .where(sql`${t.mergedInto} IS NOT NULL`),
    // Search by the names of merged rows: a few hundred rows, kept apart.
    searchFoldIndex('artist_merged_name_fold_idx', t.name).where(
      sql`${t.mergedInto} IS NOT NULL`
    ),
    searchFoldIndex('artist_merged_native_fold_idx', t.nameNative).where(
      sql`${t.mergedInto} IS NOT NULL`
    ),
    check('artist_merged_into_differs', sql`${t.mergedInto} <> ${t.id}`),
  ]
)
