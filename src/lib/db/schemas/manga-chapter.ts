/**
 * @module lib/db/schemas/manga-chapter
 *
 * Chapter-level reading data for manga: one row per `(manga, language,
 * chapter number)` plus the providers (scanlation sites, aggregators) that can
 * serve each chapter. Scoped to a parent manga via FK.
 *
 * @remarks
 * Page images are never stored. Provider image URLs are signed or expire, so
 * a source row keeps only an opaque provider reference (`ref`) and the page
 * count; pages are resolved live when the reader opens. The scraper owns the
 * writes (batched upsert on `(chapter_id, provider)`); this app owns the DDL.
 *
 * @see {@link module:lib/db/schemas/manga} for the parent series
 * @see {@link module:lib/db/schemas/episode} for the anime equivalent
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
 * Readable chapter (`manga_chapter` table) in one language.
 *
 * **Key columns:**
 * - `mangaId` — FK to {@link manga.malId}; cascade on delete.
 * - `language` — Canonical BCP-47 language of the translation (`en`, `es`,
 *   `es-419`, `pt-BR`, `fr`, `it`, `id`), normalized by the scraper.
 * - `number` — Normalized chapter number as an exact decimal (`10`, `10.5`).
 *   Extras and volumes are folded into this single axis by the scraper.
 * - `title` — Optional chapter title as published.
 *
 * @remarks
 * Unique per `(mangaId, language, number)` so a refresh from any provider
 * lands on the same row; the same chapter from several providers becomes
 * several {@link mangaChapterSource} rows.
 */
export const mangaChapter = pgTable(
  'manga_chapter',
  {
    id: serial('id').primaryKey(),
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    language: text('language').notNull(),
    number: numeric('number', { precision: 8, scale: 2 }).notNull(),
    title: text('title'),
  },
  (t) => [
    uniqueIndex('manga_chapter_manga_language_number_unique').on(
      t.mangaId,
      t.language,
      t.number
    ),
  ]
)

/**
 * Provider able to serve a chapter (`manga_chapter_source` table).
 *
 * **Key columns:**
 * - `chapterId` — FK to {@link mangaChapter.id}; cascade on delete.
 * - `provider` — Provider id (`mangadex`, `mangalivre`, `weebcentral`,
 *   `manhwaweb`, …).
 * - `ref` — Opaque provider key needed to fetch the pages (chapter id or
 *   slug). Server-side only, never exposed to the client.
 * - `pageCount` — Number of pages when the provider reported it; `null`
 *   until known.
 * - `groupName` — Scanlation group or publisher when the provider exposes it.
 * - `priority` — Preference order within a chapter (lower first), assigned
 *   from the per-language provider chain.
 * - `scrapedAt` — Last time a provider refresh confirmed this source.
 *
 * @remarks
 * Unique per `(chapterId, provider)` so scraper refreshes upsert in place.
 */
export const mangaChapterSource = pgTable(
  'manga_chapter_source',
  {
    id: serial('id').primaryKey(),
    chapterId: integer('chapter_id')
      .notNull()
      .references(() => mangaChapter.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    ref: text('ref').notNull(),
    pageCount: integer('page_count'),
    groupName: text('group_name'),
    priority: integer('priority').notNull().default(100),
    scrapedAt: timestamp('scraped_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('manga_chapter_source_chapter_provider_unique').on(
      t.chapterId,
      t.provider
    ),
  ]
)
