/**
 * @module domains/player/cast/tv-link/types
 */
import type { CastSessionLike } from '@player/cast/backends/sdk-types'
import type {
  PageTurn,
  TvChapter,
  TvQueue,
  TvTrack,
  TvUi,
} from '@player/cast/protocol'
import type { TvContext } from '@player/cast/tv-facts'
import type { SubtitleStyle } from '@player/types'

export type TvSession = Pick<
  CastSessionLike,
  | 'getCastDevice'
  | 'sendMessage'
  | 'addMessageListener'
  | 'removeMessageListener'
>

export type TvChange =
  'settings' | 'subtitles' | 'speed' | 'quality' | 'audio' | 'skip'

export interface TvLinkDeps {
  context(): TvContext
  style(): SubtitleStyle
  /** The TV screen settings, accent included. */
  ui(): TvUi
  /** Tells `listener` they changed, until the returned cleanup runs. */
  watchUi(listener: () => void): () => void
  playNext(): void
  /** What the page is playing. */
  playingUid(): string | undefined
  /** The mode a song is changing to, while it is. */
  switchingTo(): 'audio' | 'video' | undefined
  playPrevious(): void
  /** What the TV goes on with when this page does not answer. */
  queue(): TvQueue | undefined
  /** Goes to an item of the queue, the one the TV plays. */
  jumpTo(uid: string): void
  /** The song playing, worded for the TV. */
  track(isVideo: boolean): TvTrack | undefined
  /** The chapter being read, with the page on screen. */
  reading(): TvChapter | undefined
  watchReading(listener: () => void): () => void
  turnPage(to: PageTurn): void
  /** Tells the viewer the TV got what they changed. */
  confirm(change: TvChange, value?: string): void
  /** Tells `listener` the skip preference changed, until the cleanup runs. */
  watchSkip(listener: (label: string) => void): () => void
}
