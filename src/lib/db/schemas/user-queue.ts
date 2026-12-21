/**
 * @module lib/db/schemas/user-queue
 *
 * The player queue of an account (`user_queue` table), for "Keep it: On all my
 * devices". One row per user holding the whole snapshot the player already
 * stores in the browser, so a second device restores the same queue.
 *
 * @remarks
 * `userId` is the primary key and references {@link user.id} with cascade
 * delete. The snapshot is validated and size-capped before it reaches here.
 *
 * @see {@link module:lib/db/schemas/auth-schema.user} for the auth user root
 */
import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'

export const userQueue = pgTable('user_queue', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  snapshot: jsonb('snapshot').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
