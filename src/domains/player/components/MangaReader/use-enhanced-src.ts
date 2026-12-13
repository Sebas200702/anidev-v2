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
import { resolveEnhanceContainer } from '@player/utils/enhance-container'
import { useEffect, useState, type RefObject } from 'react'
import { useElementSize } from './use-element-size'

/**
 * @param url - Original page image
 * @param box - Element the page is drawn in, for the output size
 */
export const useEnhancedSrc = (
  url: string,
  box: RefObject<HTMLElement | null>
): string => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const measured = useElementSize(box)
  // Null while the box is unmeasured or mini-sized: the original shows, and
  // the enhanced copy is rendered once the box reaches its real size and
  // again whenever it grows (mini to docked, docked to fullscreen).
  const { width = 0, height = 0 } = resolveEnhanceContainer(measured) ?? {}
  const [enhanced, setEnhanced] = useState<{
    from: string
    src: string
  } | null>(null)

  useEffect(() => {
    if (!settings.enabled || width === 0) {
      setEnhanced(null)
      return
    }
    let isStale = false
    void import('@player/services/enhance').then(async (mod) => {
      const src = await mod.getStillEnhance().enhance({
        url,
        settings,
        container: { width, height },
        dpr: window.devicePixelRatio || 1,
      })
      if (!isStale) setEnhanced(src ? { from: url, src } : null)
    })
    return () => {
      isStale = true
    }
  }, [url, settings, width, height])

  return settings.enabled && enhanced?.from === url ? enhanced.src : url
}
