/**
 * Decides where the media layer goes when a page (and its dock) appears.
 *
 * @module domains/player/utils/dock-mode/util
 * @remarks
 * - dock for the current item: docked, the layer fills the dock;
 * - dock for another item while something is current: the item keeps playing
 *   in the mini-player and the dock offers "play here";
 * - dock and nothing current: the shell loads the dock's item, paused;
 * - dock for the current item scrolled out of view (`isFloating`): mini;
 * - no dock: mini while something is current, hidden otherwise.
 */
import type { LayerMode, MediaItem } from '@player/types'

/** State of the page's dock, mirrored in its `data-state` attribute. */
export type DockState = 'none' | 'idle' | 'active' | 'other'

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
 */
export const resolveDockMode = (
  current: MediaItem | undefined,
  dock: MediaItem | null,
  isFloating = false
): DockMode => {
  if (!dock)
    return { layerMode: current ? 'mini' : 'hidden', dockState: 'none' }
  if (!current) return { layerMode: 'docked', dockState: 'idle' }
  if (current.resourceId === dock.resourceId)
    return { layerMode: isFloating ? 'mini' : 'docked', dockState: 'active' }
  return { layerMode: 'mini', dockState: 'other' }
}
