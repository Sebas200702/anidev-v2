/**
 * The one error of an Undo the room refused.
 *
 * @module domains/party/session/undo-failed
 */
import { toast } from '@components/toaster'
import { clientText } from '@shared/i18n/translate/client'

/** `order`: everything came back, only not to its place. */
export const sayUndoFailed = (what: 'all' | 'order' = 'all'): void => {
  toast({
    kind: 'error',
    title:
      what === 'order'
        ? clientText('Could not restore the order')
        : clientText('Could not undo that'),
  })
}
