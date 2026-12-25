/**
 * Sends an action, asks for it, or explains why it is off.
 *
 * @module domains/party/session/request
 * @remarks
 * Checks what the person may do with the same rules as the server, so a
 * blocked press never leaves the device. Only presses come through here: what
 * the room does by itself calls `sendCommand` and stays quiet.
 */
import { toast } from '@components/toaster'
import type { PartyPermission } from '@party/types'
import type { PartyAnswer } from './api'
import { askRoom } from './asks'
import { type PartyCommandBody, sendCommand } from './commands'
import { can, levelOf } from './selectors'
import { partySessionStore } from './store'

export type RequestOutcome = 'done' | 'asked' | 'blocked' | 'failed'

export interface RequestOptions {
  /** The caller says what happened itself. */
  isQuiet?: boolean
}

/** Offline, a broken server, or a room too busy to take it. */
const isUnreached = ({ status, code }: PartyAnswer) =>
  status === 0 ||
  status >= 500 ||
  status === 429 ||
  code === 'PARTY_STALE_REVISION' ||
  code === 'PARTY_COMMAND_IN_PROGRESS'

let lastSeek = 0

const send = async (
  permissions: readonly PartyPermission[],
  body: PartyCommandBody,
  { isQuiet }: RequestOptions
): Promise<RequestOutcome> => {
  const { code, playback } = partySessionStore.getState()
  const seek = body.type === 'seek' ? ++lastSeek : 0
  const answer = await sendCommand(body)
  if (answer.isOk) return 'done'
  if (answer.status === 403 && answer.details?.permission) return 'blocked'
  const hasMovedOn = () =>
    partySessionStore.getState().code !== code ||
    ((body.type === 'next' || body.type === 'previous') &&
      partySessionStore.getState().playback?.uid !== playback?.uid)
  const isSuperseded = seek !== 0 && seek !== lastSeek
  if (isQuiet || !isUnreached(answer) || isSuperseded || hasMovedOn())
    return 'failed'
  toast({
    id: 'party-reach',
    kind: 'error',
    title: 'Could not reach the room',
    action:
      body.type === 'seek'
        ? undefined
        : {
            label: 'Retry',
            run: () => {
              if (!hasMovedOn()) return request(permissions, body)
            },
          },
  })
  return 'failed'
}

/** Does it, asks for it, or explains why it is off, whichever applies. */
export const request = (
  permissions: readonly PartyPermission[],
  body: PartyCommandBody,
  options: RequestOptions = {}
): Promise<RequestOutcome> => {
  const state = partySessionStore.getState()
  const denied = permissions.find((name) => levelOf(state, name) === 'block')
  if (denied) {
    partySessionStore.setState({ denied })
    return Promise.resolve('blocked')
  }
  if (permissions.every((name) => can(state, name)))
    return send(permissions, body, options)
  return askRoom(body, options)
}

/** {@link request} for what takes a single permission. */
export const act = (
  permission: PartyPermission,
  body: PartyCommandBody,
  options?: RequestOptions
): Promise<RequestOutcome> => request([permission], body, options)
