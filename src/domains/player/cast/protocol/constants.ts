/**
 * Fixed values of the channel between the sender and the AniDev receiver.
 *
 * @module domains/player/cast/protocol/constants
 */
import type { TvUi } from './types'

export const CAST_NAMESPACE = 'urn:x-cast:app.anidev.player'
/** Bumped when a message stops being readable by the other side. */
export const PROTOCOL_VERSION = 1

export const RECEIVER_STATES = [
  'idle',
  'loading',
  'playing',
  'paused',
  'seeking',
  'buffering',
  'error',
] as const

/** What the TV shows until the sender says otherwise. */
export const DEFAULT_TV_UI: TvUi = {
  accent: '#4a89ff',
  episodeTitle: true,
  progressBar: true,
  clock: false,
  upNext: true,
  skipTicket: true,
  thumbnails: true,
  lyrics: false,
  twoPages: false,
}
