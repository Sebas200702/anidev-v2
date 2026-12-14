/**
 * Keeps the page dock's frame in step with the music mode.
 *
 * @module domains/player/components/MediaShell/use-music-frame
 * @remarks Audio mode drops the 16:9 frame for a lyrics box and video mode
 * brings it back (S5 of `odd/tasks/player-music.md`). The dock reads
 * `data-music-mode` in its classes; the media layer follows the new size
 * through its resize observer.
 */
import { useMusicSession } from '@player/engines/audio/session/store'
import { useEffect } from 'react'

/** Marks `element` with the current music mode while a track is current. */
export const useMusicFrame = (
  element: HTMLElement | null | undefined,
  isMusic: boolean
): void => {
  const mode = useMusicSession((state) => state.mode)
  useEffect(() => {
    if (!element) return
    if (!isMusic) {
      delete element.dataset.musicMode
      return
    }
    element.dataset.musicMode = mode
  }, [element, isMusic, mode])
}
