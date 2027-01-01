/**
 * @module domains/player/cast/tv-link/types
 */
import type { CastSessionLike } from '@player/cast/backends/sdk-types'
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
  /** The viewer's accent as `#rrggbb`. */
  accent(): string | undefined
  playNext(): void
}
