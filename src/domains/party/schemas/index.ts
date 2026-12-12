/**
 * Barrel for party-rooms schemas.
 *
 * @module domains/party/schemas
 */
export {
  PARTY_EVENT_TYPES,
  partyEventSchema,
  type PartyEvent,
} from './party-event-schema'
export {
  partyPlaybackStateSchema,
  type PartyPlaybackState,
} from './playback-state-schema'
export {
  createPartyRoomRequestSchema,
  joinPartyRoomRequestSchema,
  listPartyRoomsRequestSchema,
  partyRoomRequestSchema,
  setPartyRoleRequestSchema,
} from './room-request-schema'
