/**
 * @module lib/db/schemas/manga-relations
 *
 * Junction tables linking printed media to the entities of the catalog:
 * taxonomy (genre/theme/demographic), staff (authors, artists, editors),
 * characters, producers (publishers) and related works.
 *
 * @remarks
 * The taxonomy, staff, character and producer entities are **shared** with the
 * anime domain: an author of a manga and the same person voicing an anime are
 * the same {@link module:lib/db/schemas/staff.staff} row. Only the link tables
 * are duplicated, so the app can cross-link "same author" across media.
 *
 * @see {@link module:lib/db/schemas/manga} for the printed-media root
 * @see {@link module:lib/db/schemas/anime-entity-relations} for the anime side
 */
import { index, integer, primaryKey, pgTable } from 'drizzle-orm/pg-core'
import { demographic, genre, theme } from '@db/schemas/anime-taxonomy'
import { manga } from '@db/schemas/manga'

/** Genre link (`manga_genre` table). */
export const mangaGenre = pgTable(
  'manga_genre',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    genreId: integer('genre_id')
      .notNull()
      .references(() => genre.malId, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.genreId] }),
    index('manga_genre_genre_id_idx').on(t.genreId),
  ]
)

/** Theme link (`manga_theme` table). */
export const mangaTheme = pgTable(
  'manga_theme',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    themeId: integer('theme_id')
      .notNull()
      .references(() => theme.malId, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.themeId] }),
    index('manga_theme_theme_id_idx').on(t.themeId),
  ]
)

/** Demographic link (`manga_demographic` table). */
export const mangaDemographic = pgTable(
  'manga_demographic',
  {
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    demographicId: integer('demographic_id')
      .notNull()
      .references(() => demographic.malId, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.mangaId, t.demographicId] }),
    index('manga_demographic_demographic_id_idx').on(t.demographicId),
  ]
)

export {
  mangaStaff,
  mangaCharacter,
  mangaProducer,
  mangaRelation,
} from './manga-credit-relations'
