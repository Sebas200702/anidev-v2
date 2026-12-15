/**
 * @module lib/db/schemas/manga-chapter-info
 *
 * Batch-ingested chapter catalog of a manga: one row per `(manga, chapter
 * number)` with publication metadata, independent of who can serve the pages.
 *
 * @remarks
 * Metadata only: no reading links, provider refs or page data live here (those
 * stay in {@link module:lib/db/schemas/manga-chapter}, resolved on demand).
 * The scraper source `mangaMetadata` writes these rows from metadata APIs
 * (MangaDex for titles and volumes, MangaUpdates for release dates); this app
 * owns the DDL and only reads.
 *
 * @see {@link module:lib/db/schemas/manga-publication-info} for the per-work counterpart
 */
import {
  boolean,
  date,
  index,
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
 * Catalog chapter (`manga_chapter_info` table).
 *
 * **Key columns:**
 * - `mangaId` — FK to {@link manga.malId}; cascade on delete.
 * - `number` — Normalized chapter number (exact decimal, `10`, `10.5`); joins
 *   {@link module:lib/db/schemas/manga-chapter} rows of any language.
 * - `volume` — Collected volume (`tankōbon`) number when known.
 * - `title` / `titleNative` — Chapter title (English when available) and the
 *   original-language title.
 * - `publishedAt` — First release date of the chapter.
 * - `publishedOfficial` — `true` when `publishedAt` comes from an official
 *   publisher release (e.g. MANGA Plus, Viz); `false` for a fan release date.
 * - `publishedBy` — Release group or publisher that set `publishedAt`.
 * - `pageCount` — Page count when a metadata source reported it.
 * - `sources` — Metadata sources that contributed (`mangadex`, `mangaupdates`).
 */
export const mangaChapterInfo = pgTable(
  'manga_chapter_info',
  {
    id: serial('id').primaryKey(),
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    number: numeric('number', { precision: 8, scale: 2 }).notNull(),
    volume: numeric('volume', { precision: 8, scale: 2 }),
    title: text('title'),
    titleNative: text('title_native'),
    publishedAt: date('published_at'),
    publishedOfficial: boolean('published_official').notNull().default(false),
    publishedBy: text('published_by'),
    pageCount: integer('page_count'),
    sources: text('sources').array().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('manga_chapter_info_manga_number_unique').on(
      t.mangaId,
      t.number
    ),
    index('manga_chapter_info_published_idx').on(t.publishedAt),
  ]
)
