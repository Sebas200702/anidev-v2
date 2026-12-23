/**
 * Chat of a room: the message, the request that sends one, and who may write.
 *
 * @module domains/party/schemas/chat-schema
 * @remarks
 * `text` is what a person typed and always shown as plain text. It may contain
 * a link, unlike everything about media.
 */
import { CHAT_HISTORY_LENGTH, CHAT_TEXT_MAX_LENGTH } from '@party/constants'
import { z } from 'zod'
import { codeParams, emptyObject } from './room-request-schema'

export const partyChatMessageSchema = z
  .object({
    id: z.string().min(1).max(64),
    userId: z.string().min(1).max(128),
    name: z.string(),
    avatar: z.string().nullable(),
    text: z.string().min(1).max(CHAT_TEXT_MAX_LENGTH),
    /** Server epoch milliseconds. */
    sentAt: z.number().int().nonnegative(),
  })
  .strict()

export const partyChatHistorySchema = z
  .array(partyChatMessageSchema)
  .max(CHAT_HISTORY_LENGTH)

export const sendPartyChatRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z
    .object({ text: z.string().trim().min(1).max(CHAT_TEXT_MAX_LENGTH) })
    .strict(),
})

export type PartyChatMessage = z.infer<typeof partyChatMessageSchema>
