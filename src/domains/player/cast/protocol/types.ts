/**
 * Message types of the receiver channel.
 *
 * @module domains/player/cast/protocol/types
 */
import type { z } from 'zod'

import type {
  receiverMessageSchema,
  senderMessageSchema,
  tvEpisodeSchema,
  tvUiSchema,
} from './schema'

export type TvUi = z.infer<typeof tvUiSchema>
export type TvEpisode = z.infer<typeof tvEpisodeSchema>
export type SenderMessage = z.infer<typeof senderMessageSchema>
export type ReceiverMessage = z.infer<typeof receiverMessageSchema>
export type TvState = Extract<ReceiverMessage, { type: 'state' }>['state']

type Unversioned<M> = M extends unknown ? Omit<M, 'v'> : never
/** A sender message before the version is stamped on it. */
export type SenderDraft = Unversioned<z.input<typeof senderMessageSchema>>
