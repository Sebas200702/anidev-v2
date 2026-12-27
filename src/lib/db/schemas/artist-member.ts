/**
 * @module lib/db/schemas/artist-member
 *
 * Membership of music artists in groups; both ends are artists.
 */
import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
} from 'drizzle-orm/pg-core'

import { artist } from '@db/schemas/artist'

/** One member of one group (`artist_member` table). */
export const artistMember = pgTable(
  'artist_member',
  {
    groupId: integer('group_id')
      .notNull()
      .references(() => artist.id, { onDelete: 'cascade' }),
    memberId: integer('member_id')
      .notNull()
      .references(() => artist.id, { onDelete: 'cascade' }),
    source: text('source').notNull(),
  },
  (t) => [
    primaryKey({
      name: 'artist_member_pk',
      columns: [t.groupId, t.memberId],
    }),
    index('artist_member_member_id_idx').on(t.memberId),
    check('artist_member_distinct_check', sql`${t.groupId} <> ${t.memberId}`),
  ]
)
