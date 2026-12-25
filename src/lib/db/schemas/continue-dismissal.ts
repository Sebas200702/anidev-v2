/**
 * @module lib/db/schemas/continue-dismissal
 *
 * Titles an account removed from "Continue where you left off"
 * (`continue_dismissal` table). The reading or watching position is kept.
 *
 * @remarks
 * One row per (user, kind, title). A title stays off the list while its
 * progress is not newer than `dismissedAt`, so playing or reading it again
 * brings it back without any extra write. `mediaId` is the MAL id of the
 * anime or manga named by `kind`, hence no foreign key on it.
 *
 * @see {@link module:lib/db/schemas/user-media} for watch progress
 * @see {@link module:lib/db/schemas/manga-progress} for reading progress
 */
import {
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'

export const continueDismissal = pgTable(
  'continue_dismissal',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['anime', 'manga'] }).notNull(),
    mediaId: integer('media_id').notNull(),
    dismissedAt: timestamp('dismissed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.mediaId] })]
)
