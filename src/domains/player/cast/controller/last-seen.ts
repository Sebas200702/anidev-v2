/**
 * Subscribes to a receiver and remembers the last state it reported.
 *
 * @module domains/player/cast/controller/last-seen
 * @remarks
 * Once the TV ends its session the live snapshot is reset (paused, position
 * 0), so a release that follows a TV-side stop must use this copy instead.
 */
import type {
  CastChange,
  CastControl,
  RemoteSnapshot,
} from '@player/cast/types'

/** Forwards changes to `listener`; `get` is the last snapshot seen. */
export const observeControl = (
  control: CastControl,
  listener: (change: CastChange) => void
) => {
  let seen: RemoteSnapshot = { ...control.getSnapshot() }
  const stop = control.subscribe((change) => {
    seen = { ...control.getSnapshot() }
    listener(change)
  })
  return { get: () => seen, stop }
}
