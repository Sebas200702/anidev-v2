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
export {
  partyCommandSchema,
  requiredAction,
  type PartyCommand,
  type PartyPlaybackCommand,
  type PartyQueueCommand,
} from './command-schema'
export {
  PARTY_MEDIA_KINDS,
  partyMediaItemSchema,
  type PartyMediaItem,
} from './media-item-schema'
export { submitPartyCommandRequestSchema } from './command-request-schema'
export { queueStateSchema } from './queue-state-schema'
