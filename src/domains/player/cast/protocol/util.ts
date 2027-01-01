/**
 * Encoding and decoding of the receiver channel. A message the other side
 * cannot read is dropped, never an error: versions can differ during a deploy.
 *
 * @module domains/player/cast/protocol/util
 */
import type { z } from 'zod'

import { PROTOCOL_VERSION } from './constants'
import { receiverMessageSchema, senderMessageSchema } from './schema'
import type { SenderDraft } from './types'

export const senderMessage = (draft: SenderDraft) => ({
  v: PROTOCOL_VERSION,
  ...draft,
})

function parse<S extends z.ZodType>(
  schema: S,
  data: unknown
): z.infer<S> | undefined {
  try {
    const value = typeof data === 'string' ? JSON.parse(data) : data
    const result = schema.safeParse(value)
    return result.success ? result.data : undefined
  } catch {
    return undefined
  }
}

export const parseSenderMessage = (data: unknown) =>
  parse(senderMessageSchema, data)

export const parseReceiverMessage = (data: unknown) =>
  parse(receiverMessageSchema, data)
