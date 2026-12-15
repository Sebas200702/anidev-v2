/**
 * Decides where the media layer goes when a page (and its dock) appears.
 *
 * @module domains/player/utils/dock-mode/util
 * @remarks
 * - a trailer dock is only a poster facade: entering the page never loads,
 *   queues or shows it. A different current item stays as the mini-player (no
 *   layer when nothing is current) until the user presses the facade's play;
 * - dock for the current item: docked, the layer fills the dock;
 * - dock for another item (or nothing current), on page entry: the page's
 *   item replaces the current one, so the shell loads the dock's item, paused,
 *   in the docked frame; no mini-player outlives the page it belongs to next
 *   to a dock;
 * - dock for another item, after page entry: the user played something else
 *   on purpose, so it stays current as the mini-player — unless the page is
 *   following it to its own player page (next episode, next track, a chapter
 *   or song from the queue: any kind), where it stays docked until the new
 *   page arrives; a player page never detours through the mini-player;
 * - dock for the current item scrolled out of view (`isFloating`): mini;
 * - a play click on its way to its player page (`isHandingOff`): hidden, so
 *   no mini-player flashes before the big player;
 * - no dock: mini while something is current, hidden otherwise.
 */
import type { LayerMode, MediaItem } from '@player/types'

/** State of the page's dock, mirrored in its `data-state` attribute. */
export type DockState = 'none' | 'idle' | 'active'

/** Outcome of {@link resolveDockMode}. */
export interface DockMode {
  layerMode: LayerMode
  dockState: DockState
}

/**
 * Resolves the layer mode.
 *
 * @param current - Item at the queue cursor, if any
 * @param dock - Item the page's dock shows, if the page has a dock
 * @param isFloating - The dock is out of view and the user floats on scroll
 * @param isPageEntry - The page (or its dock) just appeared; only then may the
 * dock's item replace a different current one
 * @param isFollowing - The page is navigating to the current item's page
 * @param isHandingOff - A play click is navigating to the current item's
 * player page, which has not arrived yet
 */
/** Mode when the page has a dock that does not show the current item. */
const resolveOtherDock = (
  current: MediaItem | undefined,
  dock: MediaItem,
  isPageEntry: boolean,
  isFollowing: boolean
): DockMode => {
  if (dock.kind === 'trailer')
    return { layerMode: current ? 'mini' : 'hidden', dockState: 'idle' }
  if (current && !isPageEntry)
    return isFollowing
      ? { layerMode: 'docked', dockState: 'active' }
      : { layerMode: 'mini', dockState: 'idle' }
  return { layerMode: 'docked', dockState: 'idle' }
}

export const resolveDockMode = (
  current: MediaItem | undefined,
  dock: MediaItem | null,
  isFloating = false,
  isPageEntry = true,
  isFollowing = false,
  isHandingOff = false
): DockMode => {
  if (isHandingOff && current && current.resourceId !== dock?.resourceId)
    return { layerMode: 'hidden', dockState: dock ? 'idle' : 'none' }
  if (!dock)
    return { layerMode: current ? 'mini' : 'hidden', dockState: 'none' }
  if (current?.resourceId !== dock.resourceId)
    return resolveOtherDock(current, dock, isPageEntry, isFollowing)
  return { layerMode: isFloating ? 'mini' : 'docked', dockState: 'active' }
}
