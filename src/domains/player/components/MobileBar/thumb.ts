/**
 * Thumbnail shape of the mobile bar.
 *
 * @module domains/player/components/MobileBar/thumb
 */
import type { MediaItem } from '@player/types'
import type { BarThumb } from './MobileBarView'

/**
 * Shape by kind; a song is square until its video plays, which the music
 * session says (the item payload keeps the mode it was queued with).
 */
export const getThumb = (item: MediaItem, isVideoMode: boolean): BarThumb => {
  if (item.kind === 'manga') return 'portrait'
  return item.kind !== 'music' || isVideoMode ? 'video' : 'square'
}
