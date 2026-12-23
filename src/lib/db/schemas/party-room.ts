/**
 * @module lib/db/schemas/party-room
 *
 * Synchronized party rooms (`party_room` table).
 *
 * @remarks
 * Rooms are media-kind agnostic: what plays is a queue of media items owned by
 * the player, never a column here. Live playback state lives in Dragonfly, not
 * in this table (no PostgreSQL write per playback tick).
 *
 * `password_hash` is server-only: it must never be part of a public column
 * projection.
 *
 * @see {@link module:lib/db/schemas/party-member} members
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

/** Permissions a room can grant; the party domain owns their meaning. */
export type PermissionName =
  | 'add'
  | 'order'
  | 'remove'
  | 'play'
  | 'skip'
  | 'pick'
  | 'seek'
  | 'rate'

/** What a person may do with one permission: do it, ask for it, or neither. */
export type PermissionLevel = 'allow' | 'ask' | 'block'

/**
 * A party room (`party_room` table).
 *
 * **Key columns:**
 * - `id` — Serial primary key.
 * - `code` — Short unique invite code used in shareable links.
 * - `ownerId` — Creator; FK to {@link user.id}, cascade on delete.
 * - `name` — Display name (validated at the API boundary).
 * - `accessType` — `public` (listed, joinable), `invite` (code only) or
 *   `password` (code plus password).
 * - `passwordHash` — Server-only. Set if and only if `accessType = 'password'`.
 * - `isActive` — `false` once the room is closed or idle for too long.
 * - `revision` — Last applied command revision (the server is the sequencer).
 * - `rolePermissions` — What DJs and listeners may do in this room; the default
 *   matches `DEFAULT_ROLE_PERMISSIONS` of the party domain.
 * - `chatMode` — Who may write in the chat: `everyone`, `picked` (the host and
 *   who they choose) or `off`.
 * - `lastActivityAt` — Drives the inactivity sweeper.
 */
export const partyRoom = pgTable(
  'party_room',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    accessType: text('access_type')
      .$type<'public' | 'invite' | 'password'>()
      .notNull()
      .default('public'),
    passwordHash: text('password_hash'),
    isActive: boolean('is_active').notNull().default(true),
    revision: integer('revision').notNull().default(0),
    rolePermissions: jsonb('role_permissions')
      .$type<
        Record<'dj' | 'listener', Record<PermissionName, PermissionLevel>>
      >()
      .notNull()
      .default({
        dj: {
          add: 'allow',
          order: 'allow',
          remove: 'allow',
          play: 'allow',
          skip: 'allow',
          pick: 'allow',
          seek: 'allow',
          rate: 'allow',
        },
        listener: {
          add: 'allow',
          order: 'block',
          remove: 'block',
          play: 'ask',
          skip: 'ask',
          pick: 'block',
          seek: 'block',
          rate: 'block',
        },
      }),
    chatMode: text('chat_mode')
      .$type<'everyone' | 'picked' | 'off'>()
      .notNull()
      .default('everyone'),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      'party_room_access_type_check',
      sql`${t.accessType} IN ('public', 'invite', 'password')`
    ),
    check(
      'party_room_password_consistency_check',
      sql`(${t.accessType} = 'password') = (${t.passwordHash} IS NOT NULL)`
    ),
    check(
      'party_room_chat_mode_check',
      sql`${t.chatMode} IN ('everyone', 'picked', 'off')`
    ),
    check('party_room_revision_check', sql`${t.revision} >= 0`),
    uniqueIndex('party_room_code_uidx').on(t.code),
    index('party_room_owner_id_idx').on(t.ownerId),
    // Backs the public room listing: active rooms of one access type, newest first.
    index('party_room_listing_idx').on(
      t.isActive,
      t.accessType,
      t.createdAt.desc()
    ),
    // Backs the inactivity sweeper.
    index('party_room_activity_idx').on(t.isActive, t.lastActivityAt),
  ]
)
