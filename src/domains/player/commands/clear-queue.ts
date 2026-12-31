/**
 * The "Clear" buttons of "Up next" and "History".
 *
 * @module domains/player/commands/clear-queue
 * @remarks
 * The `clear` command empties the whole queue (closing the player uses it);
 * these keep the item that is playing. Both ask by the button and can be
 * undone.
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import { captureEntries } from '@player/services/queue-restore'
import { isInRoom } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import {
  haltAutoQueue,
  readAutoQueueHalt,
  restoreAutoQueueHalt,
} from '@player/utils/auto-queue-skips'
import { countNoun, nounFor } from '@player/utils/media-noun'
import { dispatch } from './dispatch'
import { canRestore, restoreRemoved } from './restore-queue'

const itemsOf = (uids: readonly string[]): MediaItem[] => {
  const { items } = playerStore.getState().queue
  return uids.flatMap((uid) => (items[uid] ? [items[uid]] : []))
}

const getUpcoming = () => {
  const { queue } = playerStore.getState()
  return queue.playOrder.slice(queue.cursor + 1)
}

/** Removes every row after the cursor. */
export const clearUpNext = async (anchor?: HTMLElement): Promise<void> => {
  const waiting = itemsOf(getUpcoming())
  if (waiting.length === 0) return
  const verb = waiting.length === 1 ? 'is' : 'are'
  const answer = await confirmAction({
    anchor,
    title: clientText('Clear Up next?'),
    body: clientText(`{items} ${verb} waiting in it.`, {
      items: countNoun(waiting.length, nounFor(waiting)),
    }),
    confirmLabel: clientText('Clear'),
  })
  if (!answer || isInRoom()) return
  const { queue } = playerStore.getState()
  const current = queue.playOrder[queue.cursor]
  const halted = readAutoQueueHalt()
  const uids = getUpcoming()
  const entries = captureEntries(queue, uids)
  // Before the removals: each one would let the page fill the queue again.
  if (current !== undefined) haltAutoQueue(current)
  for (const uid of uids) dispatch({ type: 'remove', uid })
  toast({
    kind: 'removed',
    title: clientText('Queue cleared'),
    action: {
      label: clientText('Undo'),
      run: () => {
        if (restoreRemoved(entries)) restoreAutoQueueHalt(halted)
      },
    },
  })
}

/** Forgets what was played. */
export const clearHistory = async (anchor?: HTMLElement): Promise<void> => {
  const played = itemsOf(playerStore.getState().queue.history)
  if (played.length === 0) return
  const verb = played.length === 1 ? 'is' : 'are'
  const answer = await confirmAction({
    anchor,
    title: clientText('Clear history?'),
    body: clientText(`{items} ${verb} in it.`, {
      items: countNoun(played.length, nounFor(played)),
    }),
    confirmLabel: clientText('Clear'),
  })
  if (!answer || isInRoom()) return
  const removed = itemsOf(playerStore.getState().queue.history)
  dispatch({ type: 'restoreHistory', entries: [] })
  toast({
    kind: 'removed',
    title: clientText('History cleared'),
    action: {
      label: clientText('Undo'),
      run: () => {
        if (!canRestore(removed)) return
        const known = new Set(removed.map((item) => item.uid))
        const since = itemsOf(playerStore.getState().queue.history)
        dispatch({
          type: 'restoreHistory',
          entries: [
            ...removed,
            ...since.filter((item) => !known.has(item.uid)),
          ],
        })
      },
    },
  })
}
