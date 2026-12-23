/**
 * Asking for something you may not do by yourself.
 *
 * @module domains/party/schemas/ask-schema
 * @remarks
 * An ask is a whole command waiting for a yes: accepting it runs it.
 */
import { PARTY_PERMISSIONS } from '@party/constants'
import type { PartyPermission } from '@party/types'
import { z } from 'zod'
import { type PartyCommand, partyCommandSchema } from './command-schema'
import { codeParams, emptyObject } from './room-request-schema'

export const askPartyRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: partyCommandSchema,
})

export const answerPartyAskRequestSchema = z.object({
  params: codeParams.extend({ askId: z.uuid() }),
  query: emptyObject,
  body: z.object({ isAccepted: z.boolean() }).strict(),
})

/** What it is about, in the pieces a sentence needs. */
export interface PartyAskAbout {
  type: PartyCommand['type']
  /** What it would add, move or put on, and whose it is. */
  title?: string
  position?: number
  rate?: number
}

/** An ask as the room sees it. */
export interface PartyAsk {
  id: string
  userId: string
  /** What whoever answers must be allowed to do. */
  permissions: PartyPermission[]
  about: PartyAskAbout
}

/** An ask as it waits in Dragonfly. The command was validated on the way in. */
export const storedAskSchema = z.object({
  id: z.string(),
  userId: z.string(),
  permissions: z.array(
    z.enum(
      PARTY_PERMISSIONS as readonly [PartyPermission, ...PartyPermission[]]
    )
  ),
  command: z.custom<PartyCommand>(
    (value) => typeof value === 'object' && value !== null
  ),
  /** What was playing when they asked. */
  uid: z.string().nullable(),
})

export type StoredAsk = z.infer<typeof storedAskSchema>
