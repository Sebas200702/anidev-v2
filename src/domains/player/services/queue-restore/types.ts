/**
 * @module domains/player/services/queue-restore/types
 */
import type { MediaItem } from '@player/types'

/** An entry taken out of the queue, with what came before it. */
export interface RemovedEntry {
  item: MediaItem
  orderBefore: readonly string[]
  playBefore: readonly string[]
}
