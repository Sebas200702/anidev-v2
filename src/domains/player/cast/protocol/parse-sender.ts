/**
 * The receiver's end of the channel. Apart from the barrel on purpose: it
 * brings the schemas, which the site does not need.
 *
 * @module domains/player/cast/protocol/parse-sender
 */
import { senderMessageSchema } from './schema'
import type { SenderMessage } from './types'
import { readMessage } from './util'

/** @returns `undefined` for a message this version cannot read */
export const parseSenderMessage = (data: unknown): SenderMessage | undefined =>
  senderMessageSchema.safeParse(readMessage(data)).data
