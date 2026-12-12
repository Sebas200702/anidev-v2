/**
 * Commands a member sends to drive a party room.
 *
 * @module domains/party/schemas/command-schema
 * @remarks
 * Mirrors the player's command shape `{ id, actorId, issuedAt, baseRevision,
 * type, payload }` (unified-media-player §2.7). `actorId` and `issuedAt` are
 * accepted for compatibility and ignored: the server takes the actor from the
 * session and stamps its own clock, so neither can be spoofed or skewed.
 *
 * Playback commands are interpreted by the server. `queue` commands are opaque
 * until the player's shared queue reducer exists; their payload is size-capped
 * and must not carry URLs, because rooms never ship signed media URLs.
 */
import { z } from 'zod'
import { MAX_QUEUE_PAYLOAD_BYTES } from '@party/constants'

const MAX_POSITION_SECONDS = 10_000_000

const envelope = {
  id: z.string().min(1).max(64),
  baseRevision: z.number().int().nonnegative(),
  actorId: z.string().optional(),
  issuedAt: z.number().optional(),
}

const position = z.number().finite().min(0).max(MAX_POSITION_SECONDS)

const containsUrl = (value: unknown): boolean => {
  if (typeof value === 'string') return /https?:\/\//i.test(value)
  if (Array.isArray(value)) return value.some(containsUrl)
  if (value && typeof value === 'object') {
    return Object.values(value).some(containsUrl)
  }
  return false
}

const queuePayload = z
  .record(z.string(), z.unknown())
  .refine(
    (payload) =>
      new TextEncoder().encode(JSON.stringify(payload)).length <=
      MAX_QUEUE_PAYLOAD_BYTES,
    { message: 'Queue payload is too large' }
  )
  .refine((payload) => !containsUrl(payload), {
    message: 'Queue payload must not carry URLs',
  })

export const partyCommandSchema = z.discriminatedUnion('type', [
  z
    .object({
      ...envelope,
      type: z.literal('play'),
      payload: z.object({ position: position.optional() }).strict().optional(),
    })
    .strict(),
  z.object({ ...envelope, type: z.literal('pause') }).strict(),
  z
    .object({
      ...envelope,
      type: z.literal('seek'),
      payload: z.object({ position }).strict(),
    })
    .strict(),
  z
    .object({
      ...envelope,
      type: z.literal('rate'),
      payload: z
        .object({ rate: z.number().finite().positive().max(16) })
        .strict(),
    })
    .strict(),
  z
    .object({
      ...envelope,
      type: z.literal('setCurrent'),
      payload: z.object({ uid: z.string().min(1).max(64).nullable() }).strict(),
    })
    .strict(),
  z
    .object({ ...envelope, type: z.literal('queue'), payload: queuePayload })
    .strict(),
])

export type PartyCommand = z.infer<typeof partyCommandSchema>
export type PartyPlaybackCommand = Exclude<PartyCommand, { type: 'queue' }>

/** Whether the command drives playback (as opposed to editing the queue). */
export const isPlaybackCommand = (
  command: PartyCommand
): command is PartyPlaybackCommand => command.type !== 'queue'
