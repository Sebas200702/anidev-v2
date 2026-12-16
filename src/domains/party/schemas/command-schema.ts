/**
 * Commands a member sends to drive a party room.
 *
 * @module domains/party/schemas/command-schema
 * @remarks
 * Mirrors the player's command shape `{ id, actorId, issuedAt, baseRevision,
 * type, payload }` (unified-media-player §2.7). Playback commands and queue
 * commands are both interpreted by the server, which stamps its own clock and
 * takes the actor from the session. Rooms never ship media URLs.
 */
import { z } from 'zod'
import type { PartyRoomAction } from '@party/types'
import { MAX_POSITION_SECONDS, commandEnvelope } from './command-envelope'
import { queueCommandSchemas } from './queue-command-schema'

const position = z.number().finite().min(0).max(MAX_POSITION_SECONDS)

const playbackCommandSchemas = [
  z
    .object({
      ...commandEnvelope,
      type: z.literal('play'),
      payload: z.object({ position: position.optional() }).strict().optional(),
    })
    .strict(),
  z.object({ ...commandEnvelope, type: z.literal('pause') }).strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('seek'),
      payload: z.object({ position }).strict(),
    })
    .strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('rate'),
      payload: z
        .object({ rate: z.number().finite().positive().max(16) })
        .strict(),
    })
    .strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('setCurrent'),
      payload: z.object({ uid: z.string().min(1).max(64).nullable() }).strict(),
    })
    .strict(),
] as const

export const partyCommandSchema = z.discriminatedUnion('type', [
  ...playbackCommandSchemas,
  ...queueCommandSchemas,
])

export type PartyCommand = z.infer<typeof partyCommandSchema>
export type PartyPlaybackCommand = Extract<
  PartyCommand,
  { type: 'play' | 'pause' | 'seek' | 'rate' | 'setCurrent' }
>
export type PartyQueueCommand = Extract<
  PartyCommand,
  { type: 'enqueue' | 'remove' | 'move' | 'clear' | 'next' | 'previous' }
>

const EDIT_QUEUE_TYPES = new Set<PartyCommand['type']>([
  'enqueue',
  'remove',
  'move',
  'clear',
])

/** The permission a command needs: queue edits need `editQueue`, the rest `controlPlayback`. */
export const requiredAction = (command: PartyCommand): PartyRoomAction =>
  EDIT_QUEUE_TYPES.has(command.type) ? 'editQueue' : 'controlPlayback'
