/**
 * What someone who may add but not pick is told.
 *
 * @module domains/party/session/picks
 */
import { toast } from '@components/toaster'

export const sayLinedUp = (): void => {
  toast({
    id: 'party-lined-up',
    kind: 'info',
    title: 'Added to the queue. Someone else picks what plays.',
  })
}
