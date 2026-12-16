/**
 * The audio elements a preview buffers before a click.
 *
 * @module domains/player/services/preview/primer
 * @remarks
 * A primed element has its `src` set, `preload='metadata'` and, once the
 * metadata is known, `currentTime` already at the start of the preview
 * window, so the browser fetches little ahead of the click and `play()` starts
 * quickly. At most `PREVIEW_PRIME_MAX` elements stay live; the least
 * recently primed one is dropped first.
 */
import {
  getPreviewAudioUrl,
  loadPreviewAudio,
  resolvePreviewOffset,
  alignToWindow,
  seekToOffset,
} from './audio'
import { PREVIEW_PRIME_MAX } from './constants'
import type { PreviewSource } from './types'

/** Holds the buffered elements, one per track. */
export interface PreviewPrimer {
  /** Starts buffering `musicId` (or marks it most recent when it already is). */
  prime(musicId: number, source?: PreviewSource): void
  /** Drops the buffered element of `musicId`, if any. */
  release(musicId: number): void
  /** The buffered element of `musicId` when primed, else a new one. */
  take(musicId: number, source?: PreviewSource): HTMLAudioElement
}

/** Creates the primer; `discard` frees an element that will not play. */
export const createPreviewPrimer = (
  createAudio: () => HTMLAudioElement,
  discard: (element: HTMLAudioElement) => void,
  max = PREVIEW_PRIME_MAX
): PreviewPrimer => {
  const primed = new Map<number, HTMLAudioElement>()
  const build = (musicId: number, source?: PreviewSource) => {
    const element = loadPreviewAudio(
      createAudio(),
      getPreviewAudioUrl(musicId, source)
    )
    seekToOffset(element, resolvePreviewOffset(element, source))
    element.addEventListener(
      'loadedmetadata',
      () => alignToWindow(element, resolvePreviewOffset(element, source)),
      { once: true }
    )
    return element
  }
  return {
    prime(musicId, source) {
      const existing = primed.get(musicId)
      if (existing) {
        primed.delete(musicId)
        primed.set(musicId, existing)
        return
      }
      primed.set(musicId, build(musicId, source))
      for (const [id, element] of primed) {
        if (primed.size <= max) break
        discard(element)
        primed.delete(id)
      }
    },
    release(musicId) {
      const element = primed.get(musicId)
      if (!element) return
      discard(element)
      primed.delete(musicId)
    },
    take(musicId, source) {
      const element = primed.get(musicId)
      if (!element) return build(musicId, source)
      primed.delete(musicId)
      return element
    },
  }
}
