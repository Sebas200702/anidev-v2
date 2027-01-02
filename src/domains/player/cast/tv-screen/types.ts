/**
 * What the receiver knows and what it draws.
 *
 * @module domains/player/cast/tv-screen/types
 */
import type {
  PageTurn,
  SenderMessage,
  TvChapter,
  TvTrack,
  TvEpisode,
  TvState,
  TvUi,
} from '@player/cast/protocol'
import type { SubtitleStyle } from '@player/types'

export interface TvModel {
  ui: TvUi
  style: SubtitleStyle
  /** What plays: an episode, a song or a chapter, never two. */
  episode?: TvEpisode
  track?: TvTrack
  chapter?: TvChapter
  /** The viewer paged past the last page. */
  isEndShown?: boolean
  state: TvState
  position: number
  duration: number
  /** The info bar stays up until this time (ms). */
  infoUntil: number
  /** Last activity of a pause (ms); unset while the video is not paused. */
  quietSince?: number
  /** When the receiver went idle. */
  idleSince?: number
  /** When the up-next countdown ends (ms); unset while the card is hidden. */
  nextAt?: number
  /** The viewer closed the card, or the next episode was already asked. */
  isNextDone: boolean
  /** Skippable segment on screen and when the playhead entered it. */
  skipSeen?: { start: number; at: number }
  /** Message kinds already received: the first one is not a change. */
  seen: readonly string[]
  toast?: { title: string; until: number }
  /** The jump being chosen with the arrows. */
  aim?: { to: number; until: number }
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
  | { type: 'key'; key: string; now: number; repeat?: boolean }
  | { type: 'tick'; now: number }
  /** The receiver is asked to load media: a manga page, or something else. */
  | { type: 'load'; isPage: boolean }
  /** The viewer picked other subtitles; none without a label. */
  | { type: 'subtitles'; label?: string; now: number }

/** What the runtime has to do after an event. */
export type TvCommand =
  | { type: 'toggle' }
  | { type: 'seek'; to: number }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'stay' }
  | { type: 'stop' }
  | { type: 'page'; to: PageTurn }

/** The card of what comes after. */
export interface UpNext {
  number?: number
  artist?: string
  title: string
  artworkUrl?: string
  isOrder?: boolean
}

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
  /** Skip and up-next cards sit over the subtitles, in % from the bottom. */
  cardBottom: number
  skip?: TvEpisode['skips'][number]
  toast?: string
  /** The still of the episode sits next to its title. */
  showThumbnail: boolean
  seekDelta?: number
  /** Where OK would take the video. */
  aimTo?: number
  upNext?: UpNext & { seconds: number }
}
