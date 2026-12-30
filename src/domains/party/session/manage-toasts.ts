/**
 * What the host is told about a change: that it failed, or that it happened.
 *
 * @module domains/party/session/manage-toasts
 */
import { toast } from '@components/toaster'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

/** One error toast for all of them. */
export const FAILED_ID = 'party-manage'

/** Runs `run` only while the same room is open. */
export const inSameRoom = (run: () => unknown): (() => unknown) => {
  const { code } = partySessionStore.getState()
  return () => {
    if (partySessionStore.getState().code === code) return run()
  }
}

export const sayFailed = (retry: () => unknown): void => {
  toast({
    id: FAILED_ID,
    kind: 'error',
    title: clientText('That did not go through'),
    action: { label: clientText('Retry'), run: retry },
  })
}

export const sayDone = (
  id: string,
  title: string,
  undo: () => unknown,
  detail?: string
): void => {
  toast({
    id,
    kind: 'success',
    title,
    detail,
    action: { label: clientText('Undo'), run: inSameRoom(undo) },
  })
}
