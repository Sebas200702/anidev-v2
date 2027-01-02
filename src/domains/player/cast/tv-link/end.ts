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
  let isStayed = false
  const emit = (change: CastChange) => {
    for (const listener of listeners) listener(change)
  }
  const finish = () => {
    if (isOver || isStayed) return
    isOver = true
    emit('ended')
  }
  /**
   * A finished receiver reports itself paused at the start: passed on, it
   * would undo the end and cancel what the page was about to play.
   */
  const pass = (change: CastChange) => {
    if (change === 'ended') return finish()
    if (isOver && change !== 'error') {
      if (!control.getSnapshot().isPlaying) return
      isOver = false
    }
    emit(change)
  }
  let stop: (() => void) | undefined
  return {
    finish,
    /** What the receiver says of the end; `stay` moves nothing on. */
    hear(type: string | undefined) {
      if (type === 'ended') finish()
      else if (type === 'stay') isStayed = true
    },
    reset() {
      isOver = false
      isStayed = false
    },
    subscribe(listener: (change: CastChange) => void) {
      listeners.add(listener)
      stop ??= control.subscribe(pass)
      return () => {
        listeners.delete(listener)
        if (listeners.size) return
        stop?.()
        stop = undefined
      }
    },
  }
}
