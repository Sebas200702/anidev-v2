/**
 * Sends a change of the open room; says so when it did not go through.
 *
 * @module domains/party/session/manage-send
 * @remarks
 * Changes of the same subject (one person's role, the room's rules) supersede
 * each other: a newer one drops the error of the older and disarms its Retry.
 */
import { dismissToast } from '@components/toaster'
import { callParty } from './api'
import { FAILED_ID, inSameRoom, sayFailed } from './manage-toasts'
import { partySessionStore } from './store'

/** The newest change of each subject. */
const latest = new Map<string, symbol>()
/** The subject of the error on screen. */
let shown: string | undefined

export const send = async (
  subject: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: unknown,
  retry: () => unknown
): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const key = `${code}:${subject}`
  const mine = Symbol(key)
  latest.set(key, mine)
  if (shown === key) dismissToast(FAILED_ID)
  const again = inSameRoom(() => {
    if (latest.get(key) === mine) return retry()
  })
  const { isOk } = await callParty(method, `/${code}${path}`, body)
  if (!isOk && latest.get(key) === mine) {
    shown = key
    sayFailed(again)
  }
  return isOk
}
