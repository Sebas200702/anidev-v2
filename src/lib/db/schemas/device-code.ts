/**
 * Codes that sign a TV in from a phone (`device_code` table).
 *
 * @module lib/db/schemas/device-code
 * @remarks
 * Shape set by Better Auth's `device-authorization` plugin. A row lives a few
 * minutes: it is deleted when the TV signs in, when the phone says no, or when
 * the next code is asked for after it expired.
 */
import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from './auth-schema'

export const deviceCode = pgTable(
  'device_code',
  {
    id: text('id').primaryKey(),
    /** Secret the TV keeps and polls with. */
    deviceCode: text('device_code').notNull().unique(),
    /** Short code people read on the TV. */
    userCode: text('user_code').notNull().unique(),
    /** Account reviewing the code; set when its page is opened. */
    userId: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    status: text('status').notNull(),
    lastPolledAt: timestamp('last_polled_at', { withTimezone: true }),
    pollingInterval: integer('polling_interval'),
    clientId: text('client_id'),
    /** Name of the device that asked, shown before approving. */
    scope: text('scope'),
  },
  (table) => [
    index('device_code_expires_at_idx').on(table.expiresAt),
    index('device_code_user_id_idx').on(table.userId),
  ]
)
