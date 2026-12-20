/**
 * Loads a source into a media element and waits until it can play.
 *
 * @module domains/player/engines/audio/load-source
 */
import { VIDEO_LOAD_RETRY_DELAYS_MS } from './constants'
import { isElementError, pause, waitUntilReady } from './ready'

/** Loads `url` into `element` and waits until it can play. */
export const loadSource = async (
  element: HTMLMediaElement,
  url: string,
  signal: AbortSignal,
  position = 0,
  retry = false
) => {
  element.src = url
  // Seeking as soon as the metadata is known makes `canplay` fire at the
  // target, instead of at 0 followed by a second, slow seek.
  const seek = () => {
    element.currentTime = position
  }
  if (position > 0) element.addEventListener('loadedmetadata', seek)
  try {
    for (let attempt = 0; ; attempt += 1) {
      const ready = waitUntilReady(element, signal)
      element.load()
      try {
        return await ready
      } catch (error) {
        const wait = VIDEO_LOAD_RETRY_DELAYS_MS[attempt]
        if (!retry || !isElementError(error) || wait === undefined) throw error
        await pause(wait, signal)
        if (signal.aborted) throw error
      }
    }
  } finally {
    // A failed or aborted load must not seek the next track of this element.
    element.removeEventListener('loadedmetadata', seek)
  }
}
