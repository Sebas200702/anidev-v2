/**
 * Request schema of `POST /api/party-rooms/:code/open`.
 *
 * @module domains/party/schemas/open-request-schema
 */
import { z } from 'zod'
import { partyVersionSchema } from './playback-state-schema'
import { codeParams, emptyObject } from './room-request-schema'

const body = z
  .object({
    /** Playback page that was opened. */
    path: z.string().startsWith('/').max(300),
    /** The person starts over instead of keeping the queue. */
    isReplacing: z.boolean().optional(),
  })
  .strict()

export const openPartyPageRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body,
})

export type OpenPartyPageBody = z.infer<typeof body>

/** **Request schema** for `POST /api/party-rooms/:code/ready`. */
export const readyRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z.object({ uid: z.string().min(1).max(64) }).strict(),
})

const versionBody = partyVersionSchema
  .extend({
    uid: z.string().min(1).max(64),
    /** Nothing that lasts like the room's version plays any more. */
    isReplacing: z.boolean().optional(),
  })
  .strict()

export type PartyVersionBody = z.infer<typeof versionBody>

/** **Request schema** for `POST /api/party-rooms/:code/version`. */
export const versionRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: versionBody,
})
