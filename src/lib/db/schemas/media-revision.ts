/**
 * @module lib/db/schemas/media-revision
 * @remarks Which entities had pictures replaced or removed. Database triggers
 * on the picture tables write it; the app only reads it.
 */
import {
  bigint,
  customType,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/** 64-bit transaction id, as `pg_current_xact_id()` returns it. */
const xid8 = customType<{ data: string }>({ dataType: () => 'xid8' })

export const mediaRevision = pgTable(
  'media_revision',
  {
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id').notNull(),
    /** Milliseconds of the last change, always greater than the one before. */
    revision: bigint('revision', { mode: 'number' }).notNull(),
    changedAt: timestamp('changed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Writing transaction: what the incremental refresh reads from. */
    xid: xid8('xid').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.entityType, t.entityId] }),
    index('media_revision_xid_idx').on(t.xid),
  ]
)
