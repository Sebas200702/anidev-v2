/**
 * Reports whether the screen is a narrow portrait one to the session.
 *
 * @module domains/player/components/MangaReader/use-narrow-screen
 */
import { isNarrowPortrait } from '@player/utils/manga-view'
import { useEffect } from 'react'
import { getMangaControls } from './use-manga-session'

/** Keeps the session's `isNarrow` in step with resizes and rotations. */
export const useNarrowScreen = (): void => {
  useEffect(() => {
    const controls = getMangaControls()
    const sync = () =>
      controls.setNarrow(
        isNarrowPortrait({
          width: window.innerWidth,
          height: window.innerHeight,
        })
      )
    sync()
    window.addEventListener('resize', sync)
    window.addEventListener('orientationchange', sync)
    return () => {
      window.removeEventListener('resize', sync)
      window.removeEventListener('orientationchange', sync)
    }
  }, [])
}
