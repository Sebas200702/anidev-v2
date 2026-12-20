/**
 * Event hub of the music engine.
 *
 * @module domains/player/engines/audio/events
 * @remarks
 * Both media elements report here, but only the active one is forwarded, so
 * the element that is fading out never pauses or ends the track.
 */
import type { EngineEvent } from '@player/types'
import {
  createRecovery,
  VIDEO_RETRY_DELAYS_MS,
  VIDEO_STALL_GIVE_UP_MS,
  type MediaRecovery,
} from './recovery'

/** Subscribers plus the element listeners that feed them. */
export interface EventHub {
  emit(event: EngineEvent): void
  subscribe(listener: (event: EngineEvent) => void): () => void
  /**
   * Forwards `element` events while `isLive()` holds. A `video` element that
   * gives up goes to the `onVideoFatal` hook instead of ending the track.
   */
  bind(
    element: HTMLMediaElement,
    isLive: () => boolean,
    kind?: 'audio' | 'video'
  ): void
  /** Drops pending retries of every bound element (a new source loads). */
  cancelRecovery(): void
  clear(): void
}

/** Creates an empty hub. */
export const createEventHub = (
  onBuffering: (isBuffering: boolean) => void = () => {},
  onVideoFatal: () => void = () => {}
): EventHub => {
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
    bind(element, isLive, kind = 'audio') {
      const forward = (event: EngineEvent) => isLive() && emit(event)
      element.addEventListener('timeupdate', () =>
        forward({ type: 'timeupdate' })
      )
      element.addEventListener('ended', () => forward({ type: 'ended' }))
      for (const type of ['playing', 'pause'])
        element.addEventListener(type, () => forward({ type: 'statuschange' }))
      // Buffering follows the element's own events, for the audible one only.
      const set = (is: boolean) => () => isLive() && onBuffering(is)
      for (const type of ['waiting', 'seeking'])
        element.addEventListener(type, set(true))
      element.addEventListener('stalled', () => {
        if (isLive() && !element.paused) onBuffering(true)
      })
      for (const type of ['canplay', 'playing', 'pause', 'seeked', 'error'])
        element.addEventListener(type, set(false))
      const isVideo = kind === 'video'
      const recovery = createRecovery(element, {
        isLive,
        onFatal: () =>
          isVideo
            ? isLive() && onVideoFatal()
            : forward({ type: 'error', message: 'audio-error', fatal: true }),
        ...(isVideo && {
          delays: VIDEO_RETRY_DELAYS_MS,
          stallGiveUpMs: VIDEO_STALL_GIVE_UP_MS,
        }),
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
