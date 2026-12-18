/**
 * @module lib/db/schemas/manga-volume-info
 *
 * Collected volumes (`tankōbon`) of a manga with their cover art. A chapter's
 * thumbnail is the cover of its volume ({@link mangaChapterInfo.volume}).
 *
 * @remarks
 * Written by the scraper source `mangaMetadata` from MangaDex covers
 * (`uploads.mangadex.org`, stable public image URLs, not reading links); this
 * app owns the DDL and only reads. Chapters not yet collected in a volume
 * fall back to the manga cover.
 *
 * @see {@link module:lib/db/schemas/manga-chapter-info} for the chapters
 */
import {
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { manga } from './manga'

/**
 * Volume (`manga_volume_info` table), one row per `(manga, volume)`.
 *
 * **Key columns:**
 * - `mangaId` — FK to {@link manga.malId}; cascade on delete.
 * - `volume` — Volume number (exact decimal, joins `manga_chapter_info.volume`).
 * - `coverUrl` — Cover image (512 px rendition).
 * - `coverLocale` — Edition the cover belongs to (`ja` original first).
 * - `sources` — Metadata sources that contributed (`mangadex`).
 */
export const mangaVolumeInfo = pgTable(
  'manga_volume_info',
  {
    id: serial('id').primaryKey(),
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    volume: numeric('volume', { precision: 8, scale: 2 }).notNull(),
    coverUrl: text('cover_url'),
    coverLocale: text('cover_locale'),
    sources: text('sources').array().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('manga_volume_info_manga_volume_unique').on(
      t.mangaId,
      t.volume
    ),
  ]
)
