/**
 * The Undo of everything taken out of one's own queue.
 *
 * @module domains/player/commands/restore-queue
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import {
  restoreEntries,
  type RemovedEntry,
} from '@player/services/queue-restore'
import { getCurrentUid } from '@player/services/queue'
import { isInRoom } from '@player/services/room-state'
import { createPlayback } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'

/**
 * Whether `items` can go back: not into a room's queue, and not into the
 * queue of another kind when each kind has its own.
 */
export const canRestore = (items: readonly MediaItem[]): boolean => {
  const { queue, prefs } = playerStore.getState()
  const current = queue.items[getCurrentUid(queue) ?? '']
  const isMixing =
    !prefs.queue.isCombined &&
    current !== undefined &&
    items.some((item) => item.kind !== current.kind)
  if (!isInRoom() && !isMixing) return true
  toast({ kind: 'error', title: clientText('Could not restore the queue') })
  return false
}

/** @returns `false` when the entries could not go back */
export const restoreRemoved = (entries: readonly RemovedEntry[]): boolean => {
  if (!canRestore(entries.map((entry) => entry.item))) return false
  playerStore.setState((state) => {
    const { allowRepeats } = state.prefs.queue
    const queue = restoreEntries(state.queue, entries, allowRepeats)
    const uid = getCurrentUid(queue)
    if (uid === getCurrentUid(state.queue)) return { queue }
    return { queue, playback: createPlayback(uid, 0, 'paused') }
  })
  return true
}
