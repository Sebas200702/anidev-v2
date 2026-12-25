/**
 * The one error of an Undo the room refused.
 *
 * @module domains/party/session/undo-failed
 */
import { toast } from '@components/toaster'

/** `order`: everything came back, only not to its place. */
export const sayUndoFailed = (what: 'all' | 'order' = 'all'): void => {
  toast({
    kind: 'error',
    title:
      what === 'order' ? 'Could not restore the order' : 'Could not undo that',
  })
}
