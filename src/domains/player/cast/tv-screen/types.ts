/**
 * What the receiver knows and what it draws.
 *
 * @module domains/player/cast/tv-screen/types
 */
import type {
  SenderMessage,
  TvEpisode,
  TvState,
  TvUi,
} from '@player/cast/protocol'
import type { SubtitleStyle } from '@player/types'

export interface TvModel {
  ui: TvUi
  style: SubtitleStyle
  episode?: TvEpisode
  state: TvState
  position: number
  duration: number
  /** The info bar stays up until this time (ms). */
  infoUntil: number
  /** Last activity of a pause (ms); unset while the video is not paused. */
  quietSince?: number
  /** When the up-next countdown ends (ms); unset while the card is hidden. */
  nextAt?: number
  /** The viewer closed the card, or the next episode was already asked. */
  isNextDone: boolean
  /** Message kinds already received: the first one is not a change. */
  seen: readonly string[]
  toast?: { title: string; until: number }
  /** A remote seek that is still being shown. */
  seek?: { delta: number; until: number }
}

export type TvEvent =
  | { type: 'message'; message: SenderMessage; now: number }
  | {
      type: 'player'
      state: TvState
      position: number
      duration: number
      now: number
    }
  | { type: 'key'; key: string; now: number }
  | { type: 'tick'; now: number }

/** What the runtime has to do after an event. */
export type TvCommand =
  { type: 'toggle' } | { type: 'seek'; to: number } | { type: 'next' }

export interface TvView {
  screen:
    | 'idle'
    | 'loading'
    | 'watching'
    | 'paused'
    | 'seeking'
    | 'buffering'
    | 'error'
  showInfo: boolean
  /** Artwork and facts over a picture left paused for a while. */
  showDetails: boolean
  showClock: boolean
  /** Lowest subtitle position that nothing on screen covers. */
  subtitleFloor: number
  skip?: TvEpisode['skips'][number]
  toast?: string
  seekDelta?: number
  upNext?: NonNullable<TvEpisode['next']> & { seconds: number }
}
