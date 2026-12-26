/**
 * Says what became of copying or sharing a room's link.
 *
 * @module domains/party/utils/toast-invite
 */
import type { ShareOutcome } from '@components/share-button/types'
import { toast } from '@components/toaster'

/** The native sheet, or dismissing it, needs no word. */
export const toastInvite = (outcome: ShareOutcome): void => {
  if (outcome === 'copied')
    toast({
      id: 'party-invite',
      kind: 'info',
      icon: 'link',
      title: 'Invite link copied',
    })
  else if (outcome === 'failed')
    toast({
      id: 'party-invite',
      kind: 'error',
      title: 'Could not copy the link',
    })
}

/** "Copied", or why the code of a room was not. */
export const toastCode = (isCopied: boolean): void => {
  toast({
    id: 'party-invite',
    ...(isCopied
      ? { kind: 'info', icon: 'link', title: 'Copied' }
      : { kind: 'error', title: 'Could not copy the code' }),
  })
}
