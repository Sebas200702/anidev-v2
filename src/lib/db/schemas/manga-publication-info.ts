/**
 * @module lib/db/schemas/manga-publication-info
 *
 * Batch-ingested publication metadata of a manga that MyAnimeList does not
 * carry: latest released chapter, licensing, publishers, magazines and the
 * anime adaptation range.
 *
 * @remarks
 * Written by the scraper source `mangaMetadata` (MangaUpdates series, MangaBaka
 * crosswalk); this app owns the DDL and only reads. Kept apart from
 * {@link module:lib/db/schemas/manga} so the MAL writer never clobbers it.
 *
 * @see {@link module:lib/db/schemas/manga-chapter-info} for the chapter catalog
 */
import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { manga } from './manga'

/** A publisher of the work in one market. */
export interface MangaPublisherEntry {
  name: string
  /** `Original` (Japanese/Korean/Chinese publisher) or `English`. */
  type: string
}

/**
 * Publication metadata (`manga_publication_info` table), one row per work.
 *
 * **Key columns:**
 * - `mangaId` — Primary key and FK to {@link manga.malId}.
 * - `latestChapter` / `latestChapterAt` — Newest released chapter and its date.
 * - `finalVolume` / `totalChapters` — Final counts when the work ended.
 * - `licensed` — Licensed in English.
 * - `scanlationCompleted` — Fully translated in English.
 * - `animeStart` / `animeEnd` — Chapters the anime adaptation covers, as
 *   published (`Vol 1, Chap 1 (S1)`).
 * - `publishers` — Publishers per market ({@link MangaPublisherEntry}).
 * - `magazines` — Serializing magazines (`Shuukan Shounen Jump`).
 * - `sources` — Metadata sources that contributed (`mangaupdates`, `mangabaka`).
 */
export const mangaPublicationInfo = pgTable('manga_publication_info', {
  mangaId: integer('manga_id')
    .notNull()
    .primaryKey()
    .references(() => manga.malId, { onDelete: 'cascade' }),
  latestChapter: numeric('latest_chapter', { precision: 8, scale: 2 }),
  latestChapterAt: date('latest_chapter_at'),
  finalVolume: integer('final_volume'),
  totalChapters: integer('total_chapters'),
  licensed: boolean('licensed'),
  scanlationCompleted: boolean('scanlation_completed'),
  animeStart: text('anime_start'),
  animeEnd: text('anime_end'),
  publishers: jsonb('publishers')
    .$type<MangaPublisherEntry[]>()
    .notNull()
    .default([]),
  magazines: text('magazines').array().notNull().default([]),
  sources: text('sources').array().notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
