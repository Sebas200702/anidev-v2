/**
 * Sends an action, asks for it, or explains why it is off.
 *
 * @module domains/party/session/request
 * @remarks
 * Checks what the person may do with the same rules as the server, so a
 * blocked press never leaves the device.
 */
import type { PartyPermission } from '@party/types'
import { askRoom } from './asks'
import { type PartyCommandBody, sendCommand } from './commands'
import { can, levelOf } from './selectors'
import { partySessionStore } from './store'

/** Does it, asks for it, or explains why it is off, whichever applies. */
export const request = (
  permissions: readonly PartyPermission[],
  body: PartyCommandBody
): void => {
  const state = partySessionStore.getState()
  const denied = permissions.find((name) => levelOf(state, name) === 'block')
  if (denied) partySessionStore.setState({ denied })
  else if (permissions.every((name) => can(state, name))) void sendCommand(body)
  else void askRoom(body)
}

/** {@link request} for what takes a single permission. */
export const act = (
  permission: PartyPermission,
  body: PartyCommandBody
): void => request([permission], body)
