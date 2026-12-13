/**
 * Shows the tap zone help once, the first time a touch device opens a chapter.
 *
 * @module domains/player/components/MangaReader/use-first-zone-help
 * @remarks
 * Mockup FIG. 16: "shown ... on first open". Only coarse pointers tap the
 * page, so mouse users find it in the reading menu instead.
 */
import { useEffect } from 'react'
import { getMangaControls } from './use-manga-session'

/** `localStorage` key that remembers the help was shown. */
export const ZONES_SEEN_KEY = 'anidev:manga:zones-seen'

/** Opens the zone help once when `hasPages` first turns true on touch. */
export const useFirstZoneHelp = (hasPages: boolean): void => {
  useEffect(() => {
    if (!hasPages) return
    try {
      if (!globalThis.matchMedia?.('(pointer: coarse)').matches) return
      if (globalThis.localStorage?.getItem(ZONES_SEEN_KEY)) return
      globalThis.localStorage?.setItem(ZONES_SEEN_KEY, '1')
    } catch {
      return
    }
    getMangaControls().setMenu('zones')
  }, [hasPages])
}
