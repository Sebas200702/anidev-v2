/**
 * Source of a manga page after the image enhancement.
 *
 * @module domains/player/components/MangaReader/use-enhanced-src
 * @remarks
 * Returns the original URL until an enhanced copy is ready, and whenever the
 * filters are off, unsupported or fail: the viewer always sees the page. The
 * filter code loads only the first time the viewer turns ENHANCE on.
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { useEffect, useState, type RefObject } from 'react'

/**
 * @param url - Original page image
 * @param box - Element the page is drawn in, for the output size
 */
export const useEnhancedSrc = (
  url: string,
  box: RefObject<HTMLElement | null>
): string => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const [enhanced, setEnhanced] = useState<{
    from: string
    src: string
  } | null>(null)

  useEffect(() => {
    if (!settings.enabled) {
      setEnhanced(null)
      return
    }
    let isStale = false
    void import('@player/services/enhance').then(async (mod) => {
      const rect = box.current?.getBoundingClientRect()
      const src = await mod.getStillEnhance().enhance({
        url,
        settings,
        container: { width: rect?.width ?? 0, height: rect?.height ?? 0 },
        dpr: window.devicePixelRatio || 1,
      })
      if (!isStale) setEnhanced(src ? { from: url, src } : null)
    })
    return () => {
      isStale = true
    }
  }, [url, settings, box])

  return settings.enabled && enhanced?.from === url ? enhanced.src : url
}
