/**
 * Helpers of the preview slot: silencing an element and stepping aside.
 *
 * @module domains/player/services/preview/step-aside
 */
import type { playerStore } from '@player/stores/use-player-store/store'

/**
 * Stops an audio element and drops its source so it stops buffering.
 *
 * @remarks Removing `src` alone leaves the current resource loading; `load()`
 * resets the element and aborts the fetch.
 */
export const discard = (element: HTMLAudioElement): void => {
  element.pause()
  element.removeAttribute('src')
  element.load()
}

/**
 * Calls `onMainPlay` when the main player starts playing, so a running preview
 * steps aside. Returns the unsubscribe function.
 */
export const watchMainPlay = (
  main: typeof playerStore,
  onMainPlay: () => void
): (() => void) =>
  main.subscribe((state, previous) => {
    if (
      state.playback.status === 'playing' &&
      previous.playback.status !== 'playing'
    )
      onMainPlay()
  })
