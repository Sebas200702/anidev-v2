/**
 * Opening a source inside a room: only the room's cut, while there is one.
 *
 * @module domains/player/engines/episode/room-align/open
 * @remarks
 * Failover walks the servers of one language. In a room a language may run out
 * of servers with the right cut, so the other languages that have it follow;
 * only when none plays does this device leave the room's cut. Alone, any
 * other language that plays follows (see `other-language`).
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { openOtherLanguage } from '@player/engines/episode/other-language'
import {
  optionsForRoom,
  roomVersionOf,
} from '@player/engines/episode/room-version'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { goApart } from './apart'

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

const rescue = async (
  ctx: EpisodeContext,
  position: number,
  error: unknown
): Promise<EpisodePlaybackSource> => {
  if (isAbort(error)) throw error
  if (!roomVersionOf(ctx)) return openOtherLanguage(ctx, position, error)
  const own = ctx.option
  for (const option of optionsForRoom(ctx)) {
    if (option === own) continue
    ctx.option = option
    ctx.failover.reset()
    try {
      return await ctx.failover.open(position)
    } catch (error_) {
      if (isAbort(error_)) throw error_
    }
  }
  goApart(ctx)
  ctx.option = own
  ctx.failover.reset()
  return ctx.failover.open(position)
}

/** Opens the chosen option, or what the room allows instead. */
export const openForRoom = (ctx: EpisodeContext, position: number) =>
  ctx.failover
    .open(position)
    .catch((error: unknown) => rescue(ctx, position, error))

/** The source playing died: the next one with the room's cut. */
export const recoverForRoom = (ctx: EpisodeContext, position: number) =>
  ctx.failover
    .recover(position)
    .catch((error: unknown) => rescue(ctx, position, error))
