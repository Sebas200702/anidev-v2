/**
 * What someone who may add but not pick is told.
 *
 * @module domains/party/session/picks
 */
import { toast } from '@components/toaster'
import { clientText } from '@shared/i18n/translate/client'

export const sayLinedUp = (): void => {
  toast({
    id: 'party-lined-up',
    kind: 'info',
    title: clientText('Added to the queue. Someone else picks what plays.'),
  })
}
