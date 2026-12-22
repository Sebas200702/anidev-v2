/**
 * @module lib/db/schemas/party-removal
 *
 * People the host took out of a party room (`party_removal` table).
 *
 * @remarks
 * A removed person cannot come back to that room: without this row, removing
 * someone from a public room would last until they press join again.
 *
 * @see {@link module:lib/db/schemas/party-room} rooms
 */
import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'
import { partyRoom } from '@db/schemas/party-room'

/** One person who may not re-enter one room. */
export const partyRemoval = pgTable(
  'party_removal',
  {
    roomId: integer('room_id')
      .notNull()
      .references(() => partyRoom.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    removedAt: timestamp('removed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.userId] }),
    index('party_removal_user_id_idx').on(t.userId),
  ]
)
