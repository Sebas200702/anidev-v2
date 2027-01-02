/**
 * Pauses or floats the player when the viewer changes tabs, as they chose.
 *
 * @module domains/player/components/MediaShell/use-pause-on-hidden
 * @remarks
 * Floating needs a gesture, which a tab change is not. Where the browser
 * lets a page ask to float on its own (`enterpictureinpicture` of the media
 * session) it is registered; the visibility change tries as well.
 */
import { isCasting } from '@player/cast/availability'
import { castController } from '@player/cast/controller'
import { episodeControls } from '@player/engines/episode/session'
import { playbackControls } from '@player/services/coordinator'
import { isInRoom } from '@player/services/room-state'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'
import { pickTabChangeAction } from './tab-change'

const setFloatHandler = (handler: (() => void) | null): void => {
  try {
    navigator.mediaSession?.setActionHandler(
      'enterpictureinpicture' as MediaSessionAction,
      handler
    )
  } catch {
    // The browser does not know the action: the visibility change is all.
  }
}

const isFloating = (): boolean =>
  Boolean(
    document.pictureInPictureElement ||
    (window as { documentPictureInPicture?: { window?: unknown } })
      .documentPictureInPicture?.window
  )

/** A TV has the picture: hiding the tab must not touch it. */
const isOnTv = (): boolean => isCasting(castController.store.getState())

const float = (): void => {
  if (!isOnTv() && !isFloating()) episodeControls.togglePip()
}

export const usePauseOnHidden = (): void => {
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState !== 'hidden' || isOnTv()) return
      const state = playerStore.getState()
      const action = pickTabChangeAction(
        state.prefs.controls.onTabChange,
        state.playback.status,
        selectCurrentItem(state)?.kind
      )
      // Changing tabs must not pause a room for everyone.
      if (action === 'pause' && !isInRoom()) playbackControls.pause()
      else if (action === 'float') float()
    }
    const syncHandler = () =>
      setFloatHandler(
        playerStore.getState().prefs.controls.onTabChange === 'float'
          ? float
          : null
      )
    syncHandler()
    const unsubscribe = playerStore.subscribe((state, previous) => {
      if (
        state.prefs.controls.onTabChange !== previous.prefs.controls.onTabChange
      )
        syncHandler()
    })
    document.addEventListener('visibilitychange', onChange)
    return () => {
      document.removeEventListener('visibilitychange', onChange)
      unsubscribe()
      setFloatHandler(null)
    }
  }, [])
}
