/**
 * Message types of the receiver channel.
 *
 * @module domains/player/cast/protocol/types
 */
import type { z } from 'zod'

import type { RECEIVER_STATES } from './constants'
import type { senderMessageSchema, tvEpisodeSchema, tvUiSchema } from './schema'

export type TvUi = z.infer<typeof tvUiSchema>
export type TvEpisode = z.infer<typeof tvEpisodeSchema>
export type SenderMessage = z.infer<typeof senderMessageSchema>
export type TvState = (typeof RECEIVER_STATES)[number]
export type ReceiverMessage =
  | {
      v: number
      type: 'state'
      state: TvState
      position: number
      duration: number
    }
  /** The TV cannot fetch a signed stream, so the sender loads it. */
  | { v: number; type: 'next' }

type Unversioned<M> = M extends unknown ? Omit<M, 'v'> : never
/** A sender message before the version is stamped on it. */
export type SenderDraft = Unversioned<z.input<typeof senderMessageSchema>>
