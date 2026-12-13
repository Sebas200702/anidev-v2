/**
 * Immersive (fullscreen) reading.
 *
 * @module domains/player/components/MangaReader/immersive
 * @remarks
 * The media layer goes fullscreen as a whole, so the reader, its menus and
 * a copy of the bar stay together. `useImmersiveSync` mirrors the browser's
 * fullscreen state into the session.
 */
import { useEffect } from 'react'
import { getMangaControls } from './use-manga-session'

/** Enters or leaves fullscreen on the media layer. */
export const toggleImmersive = (): void => {
  if (document.fullscreenElement) {
    void document.exitFullscreen()
    return
  }
  // The browser may refuse (no user activation, embedded frame): stay docked.
  document
    .querySelector<HTMLElement>('[data-media-layer]')
    ?.requestFullscreen?.()
    ?.catch(() => {})
}

/** Keeps `isImmersive` in step with the browser while the reader is mounted. */
export const useImmersiveSync = (): void => {
  useEffect(() => {
    const controls = getMangaControls()
    const onChange = () =>
      controls.setImmersive(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      controls.setImmersive(false)
    }
  }, [])
}
