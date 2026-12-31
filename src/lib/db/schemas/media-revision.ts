/**
 * @module lib/db/schemas/media-revision
 * @remarks Which entities had pictures replaced or removed. Append only:
 * database triggers on the picture tables write it, the app only reads it. An
 * entity's revision is `max(revision) + sum(weight)`; the `*` row is the
 * number every other entity has.
 */
import {
  bigint,
  customType,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

/** 64-bit transaction id, as `pg_current_xact_id()` returns it. */
const xid8 = customType<{ data: string }>({ dataType: () => 'xid8' })

export const mediaRevision = pgTable(
  'media_revision',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id').notNull(),
    /** Milliseconds of the change. */
    revision: bigint('revision', { mode: 'number' }).notNull(),
    /** Changes this row stands for: compaction adds them up. */
    weight: bigint('weight', { mode: 'number' }).notNull().default(1),
    changedAt: timestamp('changed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Writing transaction: what the incremental refresh reads from. */
    xid: xid8('xid')
      .notNull()
      .default(sql`pg_current_xact_id()`),
  },
  (t) => [
    index('media_revision_entity_idx').on(t.entityType, t.entityId),
    index('media_revision_xid_idx').on(t.xid),
  ]
)
