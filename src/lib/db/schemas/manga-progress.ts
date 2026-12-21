/**
 * @module lib/db/schemas/manga-progress
 *
 * Reading position of an account (`manga_progress` table): the last chapter
 * and page the user reached in each manga, so "Continue where you left off"
 * shows the same place on every device.
 *
 * @remarks
 * One row per (user, manga). `userId` references {@link user.id} and `mangaId`
 * references {@link manga.malId}, both with cascade delete. `chapterId` is the
 * public chapter id of the reader URL (`1234` or `n12`), so it stays a string.
 * `page` is 0-based.
 *
 * @see {@link module:lib/db/schemas/auth-schema.user} for the auth user root
 * @see {@link module:lib/db/schemas/manga} for the catalog root
 */
import {
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'
import { manga } from '@db/schemas/manga'

export const mangaProgress = pgTable(
  'manga_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    mangaId: integer('manga_id')
      .notNull()
      .references(() => manga.malId, { onDelete: 'cascade' }),
    source: text('source').notNull(),
    chapterId: text('chapter_id').notNull(),
    chapterNumber: real('chapter_number'),
    page: integer('page').notNull().default(0),
    pageCount: integer('page_count').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.mangaId] }),
    index('manga_progress_user_updated_idx').on(t.userId, t.updatedAt),
  ]
)
