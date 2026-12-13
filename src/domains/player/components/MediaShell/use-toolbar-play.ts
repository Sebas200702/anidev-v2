/**
 * Plays or pauses the current item when the site toolbar's Play is pressed.
 *
 * @module domains/player/components/MediaShell/use-toolbar-play
 */
import { TOOLBAR_PLAY_EVENT } from '@components/toolbar/events'
import { playbackControls } from '@player/services/coordinator'
import { useEffect } from 'react'

/** Listens for the toolbar's request while the shell is mounted. */
export const useToolbarPlay = (): void => {
  useEffect(() => {
    const onPlay = () => playbackControls.toggle()
    window.addEventListener(TOOLBAR_PLAY_EVENT, onPlay)
    return () => window.removeEventListener(TOOLBAR_PLAY_EVENT, onPlay)
  }, [])
}
