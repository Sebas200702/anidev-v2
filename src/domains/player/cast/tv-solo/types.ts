/**
 * @module domains/player/cast/tv-solo/types
 */
import type { TvEpisode, TvQueue, TvQueueItem } from '@player/cast/protocol'
import type { ReceiverMedia } from '@player/cast/types'
import type { pollPlayback } from '@player/engines/episode/playback'
import type { CastTarget } from '@player/types'

export type TvNext = NonNullable<TvEpisode['next']>

/** What the TV asks the sender for, as it goes out on the channel. */
export interface TvAsk {
  type: string
  to?: string
}

export interface SoloDeps {
  /** No sender is connected. */
  isAlone(): boolean
  /** The ways to play the item, the best first; none when it cannot be. */
  open(
    item: TvQueueItem,
    queue: TvQueue,
    signal: AbortSignal
  ): Promise<ReceiverMedia[]>
  play(media: ReceiverMedia, item: TvQueueItem): void
  /** Where the media is, to take it up from there. */
  position(): number
  /** Nothing of the queue could be opened. */
  onStuck(): void
  /** The remote asked for what only the sender can do. */
  onUnable(): void
  /** Tells the senders which item the TV went on to. */
  tellMoved(uid: string): void
}

export interface OpenOptions {
  origin: string
  signal: AbortSignal
  poll?: typeof pollPlayback
}

export type Opener = (
  item: TvQueueItem,
  queue: TvQueue,
  options: OpenOptions
) => Promise<CastTarget[]>
