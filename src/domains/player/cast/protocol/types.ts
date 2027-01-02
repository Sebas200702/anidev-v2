/**
 * Message types of the receiver channel.
 *
 * @module domains/player/cast/protocol/types
 */
import type { z } from 'zod'

import type { RECEIVER_STATES } from './constants'
import type { senderMessageSchema, tvEpisodeSchema, tvUiSchema } from './schema'
import type {
  nextDetailSchema,
  tvChapterSchema,
  tvTrackSchema,
} from './schema-media'

export type TvUi = z.infer<typeof tvUiSchema>
export type TvEpisode = z.infer<typeof tvEpisodeSchema>
export type SenderMessage = z.infer<typeof senderMessageSchema>
export type TvTrack = z.infer<typeof tvTrackSchema>
export type TvChapter = z.infer<typeof tvChapterSchema>
export type TvNextDetail = z.infer<typeof nextDetailSchema>
/** Where the TV remote asks the reader to go. */
export type PageTurn = 'next' | 'previous' | 'chapter'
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
  | { v: number; type: 'previous' }
  /** The media played to its end. */
  | { v: number; type: 'ended' }
  /** The viewer turned down what follows. */
  | { v: number; type: 'stay' }
  /** The viewer asks for the source that did not load. */
  | { v: number; type: 'retry' }
  | { v: number; type: 'page'; to: PageTurn }

type Unversioned<M> = M extends unknown ? Omit<M, 'v'> : never
/** A sender message before the version is stamped on it. */
export type SenderDraft = Unversioned<z.input<typeof senderMessageSchema>>
