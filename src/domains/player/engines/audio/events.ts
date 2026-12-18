/**
 * Event hub of the music engine.
 *
 * @module domains/player/engines/audio/events
 * @remarks
 * Both media elements report here, but only the active one is forwarded, so
 * the element that is fading out never pauses or ends the track.
 */
import type { EngineEvent } from '@player/types'
import { createRecovery } from './recovery'
import type { MediaRecovery } from './recovery'

/** Subscribers plus the element listeners that feed them. */
export interface EventHub {
  emit(event: EngineEvent): void
  subscribe(listener: (event: EngineEvent) => void): () => void
  /** Forwards `element` events while `isLive()` holds. */
  bind(element: HTMLMediaElement, isLive: () => boolean): void
  /** Drops pending retries of every bound element (a new source loads). */
  cancelRecovery(): void
  clear(): void
}

/** Creates an empty hub. */
export const createEventHub = (): EventHub => {
  const listeners = new Set<(event: EngineEvent) => void>()
  const recoveries = new Set<MediaRecovery>()
  const cancelRecovery = () => {
    for (const recovery of recoveries) recovery.dispose()
  }
  const emit = (event: EngineEvent) => {
    for (const listener of listeners) listener(event)
  }
  return {
    emit,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    bind(element, isLive) {
      const forward = (event: EngineEvent) => isLive() && emit(event)
      element.addEventListener('timeupdate', () =>
        forward({ type: 'timeupdate' })
      )
      element.addEventListener('ended', () => forward({ type: 'ended' }))
      for (const type of ['playing', 'pause'])
        element.addEventListener(type, () => forward({ type: 'statuschange' }))
      const recovery = createRecovery(element, {
        isLive,
        onFatal: () =>
          forward({ type: 'error', message: 'audio-error', fatal: true }),
      })
      recoveries.add(recovery)
      element.addEventListener(
        'error',
        () => isLive() && recovery.handleError()
      )
    },
    cancelRecovery,
    clear() {
      cancelRecovery()
      listeners.clear()
    },
  }
}
