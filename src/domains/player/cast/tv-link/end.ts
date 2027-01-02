/**
 * The end of the media as the sender hears it: from the SDK or from our
 * receiver, once per load.
 *
 * @module domains/player/cast/tv-link/end
 */
import type { CastChange, CastControl } from '@player/cast/types'

export const createEndRelay = (control: CastControl) => {
  const listeners = new Set<(change: CastChange) => void>()
  let isOver = false
  const finish = () => {
    if (isOver) return
    isOver = true
    for (const listener of listeners) listener('ended')
  }
  return {
    finish,
    /** What the receiver says of the end; `stay` moves nothing on. */
    hear(type: string | undefined) {
      if (type === 'ended') finish()
      else if (type === 'stay') isOver = true
    },
    reset() {
      isOver = false
    },
    subscribe(listener: (change: CastChange) => void) {
      listeners.add(listener)
      const stop = control.subscribe((change) =>
        change === 'ended' ? finish() : listener(change)
      )
      return () => {
        listeners.delete(listener)
        stop()
      }
    },
  }
}
