/**
 * Holds the receiver while the page opens another source, and remembers how
 * the viewer had it, which the held receiver no longer tells.
 *
 * @module domains/player/cast/engine/switch-hold
 */
import type { CastControl, RemoteSnapshot } from '@player/cast/types'

export const createSwitchHold = (control: () => CastControl | undefined) => {
  let wasPaused: boolean | undefined
  return {
    start() {
      const held = control()
      if (!held?.hold) return
      wasPaused ??= !held.getSnapshot().isPlaying
      held.hold(true)
    },
    /** The receiver state as the viewer had it; frees an unchanged stream. */
    settle(remote: RemoteSnapshot | undefined, isSameStream: boolean) {
      if (wasPaused === undefined) return remote
      const isPaused = wasPaused
      wasPaused = undefined
      if (isSameStream) control()?.hold?.(false)
      return remote && { ...remote, isPaused }
    },
  }
}
