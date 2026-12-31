/**
 * The X of a queue row.
 *
 * @module domains/player/commands/remove-from-queue
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { captureEntries } from '@player/services/queue-restore'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  skipInAutoQueue,
  unskipInAutoQueue,
} from '@player/utils/auto-queue-skips'
import { dispatch } from './dispatch'
import { restoreRemoved } from './restore-queue'

/** Removes the row at once; the toast puts it back in the same place. */
export const removeFromQueue = (uid: string): void => {
  const { queue } = playerStore.getState()
  const item = queue.items[uid]
  const entries = captureEntries(queue, [uid])
  if (item) skipInAutoQueue(item)
  dispatch({ type: 'remove', uid })
  if (!item) return
  toast({
    kind: 'removed',
    title: clientText('Removed from the queue'),
    detail: item.title,
    image: item.artworkUrl,
    action: {
      label: clientText('Undo'),
      run: () => {
        if (restoreRemoved(entries)) unskipInAutoQueue(item)
      },
    },
  })
}
