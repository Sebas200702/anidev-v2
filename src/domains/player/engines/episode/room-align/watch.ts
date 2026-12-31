/**
 * Moves this device to the room's version when it is known or changes.
 *
 * @module domains/player/engines/episode/room-align/watch
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EpisodeContext } from '@player/engines/episode/context'
import { languageKey } from '@player/engines/episode/languages'
import {
  fitsRoom,
  optionForRoom,
  roomVersionOf,
} from '@player/engines/episode/room-version'
import { publishSelection } from '@player/engines/episode/selection'
import { patchSession } from '@player/engines/episode/session'
import type { SourceSwitcher } from '@player/engines/episode/switch'
import { roomSessionStore } from '@player/services/room-state'
import { goApart } from './apart'

const align = (ctx: EpisodeContext, switchSource: SourceSwitcher) => {
  // While opening, the source is checked against the version by itself.
  if (!ctx.isTitleOpen || !ctx.playing) return
  if (roomVersionOf(ctx) && !fitsRoom(ctx, ctx.playing.id)) {
    const previous = ctx.option
    const option = optionForRoom(ctx)
    if (option)
      return void switchSource({
        label: clientText("the room's version"),
        apply() {
          ctx.option = option
          ctx.failover.reset()
          patchSession({ selectedKey: languageKey(option) })
        },
        undo() {
          ctx.option = previous
          goApart(ctx)
        },
      })
    goApart(ctx)
  }
  publishSelection(ctx)
}

/** Sets `ctx.alignToRoom` and follows the room; returns how to stop. */
export const watchRoomVersion = (
  ctx: EpisodeContext,
  switchSource: SourceSwitcher
): (() => void) => {
  ctx.alignToRoom = () => align(ctx, switchSource)
  return roomSessionStore.subscribe(({ version: next }, { version: last }) => {
    if (next?.uid === last?.uid && next?.seconds === last?.seconds) return
    ctx.isApart = false
    ctx.alignToRoom?.()
  })
}
