/**
 * Applies the layer mode the current item and the page's dock call for.
 *
 * @module domains/player/components/MediaShell/apply-dock-mode
 */
import { dispatch } from '@player/commands'
import { playbackControls } from '@player/services/coordinator'
import { isInRoom, roomSessionStore } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { isDockHandoffPending } from '@player/utils/dock-handoff'
import { resolveDockMode } from '@player/utils/dock-mode'
import { createMiniPolicy } from '@player/utils/mini-policy'
import { type DockRefs, withRoomItem } from './dock-scan'
import { isQueueFollowing } from './use-queue-follow'

/** Two episodes of the same anime. */
const isSameWork = (
  a: { kind: string; payload?: unknown } | undefined,
  b: { kind: string; payload?: unknown }
): boolean => {
  if (a?.kind !== 'episode' || b.kind !== 'episode') return false
  const malId = (item: { payload?: unknown }) =>
    (item.payload as { malId?: number } | undefined)?.malId
  return malId(a) !== undefined && malId(a) === malId(b)
}

/** The page is about something that plays; a trailer is only offered. */
const hasOwnItem = (dock: DockRefs): dock is DockRefs & { item: MediaItem } =>
  !dock.isRoom && dock.item !== null && dock.item.kind !== 'trailer'

/**
 * Whether the page has its own player for something the room is not on. That
 * page keeps its poster and the room's picture hides: never two at once.
 */
const isAwayFromRoom = (
  dock: DockRefs,
  current: { resourceId: string } | undefined
): boolean =>
  isInRoom() && hasOwnItem(dock) && dock.item.resourceId !== current?.resourceId

const setPaused = () =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, status: 'paused' },
  }))

/** Entering the page of something that failed loads it again, paused. */
const retryFailed = (
  dock: DockRefs,
  current: { resourceId: string } | undefined
): void => {
  if (!dock.item || current?.resourceId !== dock.item.resourceId) return
  if (playerStore.getState().playback.status !== 'error') return
  setPaused()
  playbackControls.retry()
}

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
  refs: DockRefs,
  allowLoad: boolean,
  isFloating = false,
  isRetuned = false
): void => {
  const current = selectCurrentItem(playerStore.getState())
  const dock = withRoomItem(refs, current, isInRoom())
  const resolved = resolveDockMode(
    current,
    dock.item,
    isFloating,
    allowLoad && !isInRoom(),
    !allowLoad && isQueueFollowing(),
    isDockHandoffPending()
  )
  const isAway = isAwayFromRoom(dock, current)
  if (isAway) {
    resolved.layerMode = 'hidden'
    resolved.dockState = 'idle'
  }
  const { room } = roomSessionStore.getState()
  room?.setAway?.(isAway)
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
    isDismissed:
      ui.dismissedUid !== undefined && ui.dismissedUid === current?.uid,
  })
  if (shouldPause) playbackControls.pause()
  // A page never replaces what a room is playing.
  if (
    allowLoad &&
    !isInRoom() &&
    dockState === 'idle' &&
    layerMode === 'docked' &&
    dock.item
  ) {
    // Previous/next episode pages of the work being watched keep playing.
    const keepsPlaying =
      ['playing', 'loading'].includes(playback.status) &&
      isSameWork(current, dock.item)
    dispatch({ type: 'playNow', item: dock.item })
    if (!keepsPlaying) setPaused()
    applyDockMode(refs, false, isFloating)
    return
  }
  if (allowLoad) retryFailed(dock, current)
  if (dock.element) {
    dock.element.dataset.state = dockState
    if (dock.isRoom) dock.element.dataset.kind = dock.item?.kind ?? ''
  }
  playerStore.setState((state) =>
    state.ui.layerMode === layerMode
      ? state
      : { ui: { ...state.ui, layerMode } }
  )
}
