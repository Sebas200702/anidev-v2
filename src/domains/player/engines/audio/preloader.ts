/**
 * Warms the browser cache with the next track's audio.
 *
 * @module domains/player/engines/audio/preloader
 */
import type { MusicItem } from '@player/types'
import { getItemUrl } from './helpers'

/** A hidden `<audio>` that fetches the next track ahead. */
export interface Preloader {
  /** Warms `next` in `mode` (its own mode by default). */
  load(next: MusicItem, mode?: 'audio' | 'video'): void
  release(): void
}

/** Creates the preloader; the element is allocated on first use. */
export const createPreloader = (
  createAudio: () => HTMLAudioElement = () => new Audio()
): Preloader => {
  let element: HTMLAudioElement | undefined
  return {
    load(next, mode) {
      element ??= createAudio()
      element.preload = 'auto'
      element.src = getItemUrl(next, mode)
    },
    release: () => element?.removeAttribute('src'),
  }
}
