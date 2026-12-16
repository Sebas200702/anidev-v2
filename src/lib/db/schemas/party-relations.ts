/**
 * @module lib/db/schemas/party-relations
 *
 * Drizzle relation graph for party rooms, kept apart from the tables to avoid
 * circular imports.
 */
import { relations } from 'drizzle-orm'
import { user } from '@db/schemas/auth-schema'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'

/** Relations: room → owner and members; member → room and user. */
export const partyRoomRelations = relations(partyRoom, ({ one, many }) => ({
  owner: one(user, { fields: [partyRoom.ownerId], references: [user.id] }),
  members: many(partyMember),
}))

export const partyMemberRelations = relations(partyMember, ({ one }) => ({
  room: one(partyRoom, {
    fields: [partyMember.roomId],
    references: [partyRoom.id],
  }),
  user: one(user, { fields: [partyMember.userId], references: [user.id] }),
}))
