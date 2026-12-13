/**
 * Request schema of `POST /api/party-rooms/:code/commands`.
 *
 * @module domains/party/schemas/command-request-schema
 */
import { z } from 'zod'
import { partyCommandSchema } from './command-schema'
import { partyRoomRequestSchema } from './room-request-schema'

export const submitPartyCommandRequestSchema = z.object({
  params: partyRoomRequestSchema.shape.params,
  query: partyRoomRequestSchema.shape.query,
  body: partyCommandSchema,
})
