/**
 * Opens the preferences panel when page code asks for it.
 *
 * @module domains/player/components/MediaShell/use-prefs-open-event
 * @remarks
 * The site toolbar lives outside the player, so it dispatches
 * `OPEN_PREFS_EVENT` on `window` instead of importing the panel.
 */
import { OPEN_PREFS_EVENT, openPrefsPanel } from '@player/services/prefs-panel'
import type { PrefsSectionId } from '@player/utils/prefs-sections'
import { useEffect } from 'react'

/** Listens for the open request while the shell is mounted. */
export const usePrefsOpenEvent = (): void => {
  useEffect(() => {
    const onOpen = (event: Event) =>
      openPrefsPanel((event as CustomEvent<PrefsSectionId | undefined>).detail)
    window.addEventListener(OPEN_PREFS_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_PREFS_EVENT, onOpen)
  }, [])
}
