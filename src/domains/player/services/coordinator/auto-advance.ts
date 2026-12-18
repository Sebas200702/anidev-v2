/**
 * Whether an item that ended goes on to the next one by itself.
 *
 * @module domains/player/services/coordinator/auto-advance
 * @remarks
 * Songs and trailers advance on their own; episodes and chapters offer their
 * own "next" card. A song only advances when the viewer lets songs go on
 * ("Go on to the next").
 */
import type { MediaItem, PlayerPrefs } from '@player/types'

export const canAdvanceByItself = (
  item: MediaItem,
  prefs: PlayerPrefs
): boolean =>
  item.transition.autoAdvance &&
  (item.kind !== 'music' || prefs.queue.autoNext.includes('music'))
