/**
 * Applies the layer mode the current item and the page's dock call for.
 *
 * @module domains/player/components/MediaShell/apply-dock-mode
 */
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator/controls'
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { isDockHandoffPending } from '@player/utils/dock-handoff'
import { resolveDockMode } from '@player/utils/dock-mode'
import { createMiniPolicy } from '@player/utils/mini-policy'
import type { DockRefs } from './dock-scan'
import { isQueueFollowing } from './use-queue-follow'

const applyMiniPolicy = createMiniPolicy()

/**
 * Applies the layer mode and the dock's `data-state`.
 *
 * With `allowLoad` (page entry) a different current item is replaced by the
 * dock's, paused; without it the current item was played on purpose (a song
 * card) and stays, as the mini-player. A page entry for the current item that
 * is in the `error` state loads it again (paused) instead of keeping the
 * stale failure until "Retry" is pressed. `isRetuned` marks a re-run caused
 * by the mini player preferences changing.
 */
export const applyDockMode = (
  dock: DockRefs,
  allowLoad: boolean,
  isFloating = false,
  isRetuned = false
): void => {
  const current = selectCurrentItem(playerStore.getState())
  const resolved = resolveDockMode(
    current,
    dock.item,
    isFloating,
    allowLoad,
    !allowLoad && isQueueFollowing(),
    isDockHandoffPending()
  )
  const { dockState } = resolved
  const { prefs, ui, playback } = playerStore.getState()
  const { layerMode, shouldPause } = applyMiniPolicy({
    wanted: resolved.layerMode,
    shown: ui.layerMode,
    current,
    mini: prefs.mini,
    isFloating: isFloating && dockState === 'active',
    isRetuned,
    isResting: ['idle', 'paused'].includes(playback.status),
  })
  if (shouldPause) playbackControls.pause()
  if (
    allowLoad &&
    dockState === 'idle' &&
    layerMode === 'docked' &&
    dock.item
  ) {
    dispatch({ type: 'playNow', item: dock.item })
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'paused' },
    }))
    applyDockMode(dock, false, isFloating)
    return
  }
  if (
    allowLoad &&
    dock.item &&
    current?.resourceId === dock.item.resourceId &&
    playerStore.getState().playback.status === 'error'
  ) {
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'paused' },
    }))
    playbackControls.retry()
  }
  if (dock.element) dock.element.dataset.state = dockState
  playerStore.setState((state) =>
    state.ui.layerMode === layerMode
      ? state
      : { ui: { ...state.ui, layerMode } }
  )
}
