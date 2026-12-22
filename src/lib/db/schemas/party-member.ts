/**
 * @module lib/db/schemas/party-member
 *
 * Members of a party room (`party_member` table).
 *
 * @see {@link module:lib/db/schemas/party-room} rooms
 */
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { user } from '@db/schemas/auth-schema'
import {
  type PermissionLevel,
  type PermissionName,
  partyRoom,
} from '@db/schemas/party-room'

/**
 * A user's membership in a room (`party_member` table).
 *
 * **Key columns:**
 * - `roomId` — FK to {@link partyRoom.id}, cascade on delete.
 * - `userId` — FK to {@link user.id}, cascade on delete.
 * - `role` — `host` (exactly one per active room), `dj` or `listener`.
 * - `permissionOverrides` — This person's changes on top of their role.
 * - `canChat` — What the host decided about this person writing in the chat;
 *   `null` follows the room's `chatMode`.
 * - `lastSeenAt` — Last heartbeat; members unseen for too long are dropped.
 */
export const partyMember = pgTable(
  'party_member',
  {
    id: serial('id').primaryKey(),
    roomId: integer('room_id')
      .notNull()
      .references(() => partyRoom.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: text('role')
      .$type<'host' | 'dj' | 'listener'>()
      .notNull()
      .default('listener'),
    permissionOverrides: jsonb('permission_overrides')
      .$type<Partial<Record<PermissionName, PermissionLevel>>>()
      .notNull()
      .default({}),
    canChat: boolean('can_chat'),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      'party_member_role_check',
      sql`${t.role} IN ('host', 'dj', 'listener')`
    ),
    uniqueIndex('party_member_room_user_uidx').on(t.roomId, t.userId),
    // At most one host per room, enforced by the database.
    uniqueIndex('party_member_one_host_uidx')
      .on(t.roomId)
      .where(sql`${t.role} = 'host'`),
    index('party_member_user_id_idx').on(t.userId),
    // Backs host succession: oldest member of a room first.
    index('party_member_room_joined_idx').on(t.roomId, t.joinedAt),
  ]
)
