/**
 * Event envelope broadcast to the members of a party room.
 *
 * @module domains/party/schemas/party-event-schema
 * @remarks
 * - `command`: a confirmed player command with the room's new `revision`.
 * - `playback`: the authoritative playback state (snapshot on connect).
 * - `queue`: the ordered queue (snapshot on connect).
 * - `members`: someone joined, left, was removed, or changed role or
 *   permissions; the host changed.
 * - `room`: what each role may do, or who may write, changed (snapshot on
 *   connect).
 * - `chat`: a message, or the recent ones (snapshot on connect while the chat is
 *   on, and when the host turns it back on).
 * - `ask`: a member asks for something they may not do themselves, or someone
 *   answered.
 * - `closed`: the room ended; the stream closes after it.
 *
 * `data` is opaque to the server and must never carry media URLs (a chat message
 * may contain whatever a person typed): every client
 * resolves its own sources. Validated strictly when read back from Pub/Sub.
 */
import { z } from 'zod'

export const PARTY_EVENT_TYPES = [
  'command',
  'room',
  'ask',
  'playback',
  'queue',
  'members',
  'chat',
  'closed',
] as const

export const partyEventSchema = z
  .object({
    type: z.enum(PARTY_EVENT_TYPES),
    /** Room revision after this event; clients use it to ignore duplicates. */
    revision: z.number().int().nonnegative().optional(),
    data: z.unknown(),
  })
  .strict()

export type PartyEvent = z.infer<typeof partyEventSchema>
