/**
 * Sends a change of the open room; says so when it did not go through.
 *
 * @module domains/party/session/manage-send
 */
import { callParty } from './api'
import { inSameRoom, sayFailed } from './manage-toasts'
import { partySessionStore } from './store'

export const send = async (
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: unknown,
  retry: () => unknown
): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const again = inSameRoom(retry)
  const { isOk } = await callParty(method, `/${code}${path}`, body)
  if (!isOk) sayFailed(again)
  return isOk
}
