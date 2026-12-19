/**
 * Browser (pinch) zoom state of the page, read from the visual viewport.
 *
 * @module domains/player/components/MangaReader/use-native-zoom
 */
import { useEffect, useState } from 'react'

/** Scale above which the page counts as pinch-zoomed by the browser. */
const NATIVE_ZOOM_EPSILON = 1.01

/** True while the browser's own pinch zoom is active. */
export const isNativeZoomed = (): boolean =>
  (globalThis.visualViewport?.scale ?? 1) > NATIVE_ZOOM_EPSILON

/** Reactive {@link isNativeZoomed}, updated on visual viewport resizes. */
export const useNativeZoomed = (): boolean => {
  const [zoomed, setZoomed] = useState(false)
  useEffect(() => {
    const viewport = globalThis.visualViewport
    if (!viewport) return
    const sync = () => setZoomed(isNativeZoomed())
    sync()
    viewport.addEventListener('resize', sync)
    return () => viewport.removeEventListener('resize', sync)
  }, [])
  return zoomed
}
