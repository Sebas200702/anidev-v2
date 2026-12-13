/**
 * Tracks whether the media layer is the fullscreen element.
 *
 * @module domains/player/components/MediaShell/use-fullscreen
 */
import { useEffect, useState } from 'react'
import { isLayerFullscreen } from './browser'

/** `true` while the media layer is fullscreen. */
export const useIsFullscreen = (): boolean => {
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const update = () => setIsFullscreen(isLayerFullscreen())
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  return isFullscreen
}
