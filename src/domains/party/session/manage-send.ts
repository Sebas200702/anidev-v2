/**
 * Sends a change of the open room; says so when it did not go through.
 *
 * @module domains/party/session/manage-send
 * @remarks
 * A newer change of the same field replaces the older one: its error goes away
 * and its Retry leaves that field alone.
 */
import { dismissToast } from '@components/toaster'
import { callParty } from './api'
import { type Field, showFields } from './manage-ledger'
import { FAILED_ID, inSameRoom, sayFailed } from './manage-toasts'
import { partySessionStore } from './store'

/** The newest change of each field. */
const latest = new Map<string, symbol>()
/** Whether everything the error on screen is about was replaced. */
let isReplaced: (() => boolean) | undefined

export const send = async (
  fields: readonly Field[],
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: unknown,
  /** Gets the keys of the fields still worth changing. */
  retry: (keys: ReadonlySet<string>) => unknown
): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const mine = Symbol(path)
  const keyOf = ({ key }: Field) => `${code}:${key}`
  const isMine = (field: Field) => latest.get(keyOf(field)) === mine
  for (const field of fields) {
    if (field.isMark) latest.set(keyOf(field), mine)
  }
  if (isReplaced?.()) dismissToast(FAILED_ID)
  const asked = fields.filter((field) => field.isAsked)
  const settle = showFields(code ?? '', fields)
  const again = inSameRoom(() => {
    const alive = asked.filter(isMine)
    if (alive.length) return retry(new Set(alive.map(({ key }) => key)))
  })
  const { isOk } = await callParty(method, `/${code}${path}`, body)
  settle(isOk)
  if (!isOk && asked.some(isMine)) {
    isReplaced = () => !asked.some(isMine)
    sayFailed(again)
  }
  return isOk
}
