/**
 * @module domains/player/cast/tv-link/types
 */
import type { CastSessionLike } from '@player/cast/backends/sdk-types'
import type { TvUi } from '@player/cast/protocol'
import type { TvContext } from '@player/cast/tv-facts'
import type { SubtitleStyle } from '@player/types'

export type TvSession = Pick<
  CastSessionLike,
  | 'getCastDevice'
  | 'sendMessage'
  | 'addMessageListener'
  | 'removeMessageListener'
>

export interface TvLinkDeps {
  context(): TvContext
  style(): SubtitleStyle
  /** The TV screen settings, accent included. */
  ui(): TvUi
  /** Tells `listener` they changed, until the returned cleanup runs. */
  watchUi(listener: () => void): () => void
  playNext(): void
}
