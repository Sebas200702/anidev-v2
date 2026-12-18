/**
 * What the player does when the viewer changes tabs.
 *
 * @module domains/player/components/MediaShell/tab-change
 */
import type { ControlsPrefs, MediaItem, PlaybackStatus } from '@player/types'

/** `pause` stops what plays; `float` moves an episode to a floating window. */
export type TabChangeAction = 'pause' | 'float'

/**
 * The action for a tab that just hid, if any. Only an episode has a floating
 * window, so a song or a chapter that is asked to float keeps playing.
 */
export const pickTabChangeAction = (
  choice: ControlsPrefs['onTabChange'],
  status: PlaybackStatus,
  kind: MediaItem['kind'] | undefined
): TabChangeAction | undefined => {
  if (status !== 'playing' || choice === 'play') return undefined
  if (choice === 'pause') return 'pause'
  return kind === 'episode' ? 'float' : undefined
}
