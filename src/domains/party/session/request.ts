/**
 * Sends an action, asks for it, or explains why it is off.
 *
 * @module domains/party/session/request
 * @remarks
 * Checks what the person may do with the same rules as the server, so a
 * blocked press never leaves the device. Only presses come through here: what
 * the room does by itself calls `sendCommand` and stays quiet.
 */
import { dismissToast, toast } from '@components/toaster'
import type { PartyPermission } from '@party/types'
import type { PartyAnswer } from './api'
import { askRoom } from './asks'
import { type PartyCommandBody, sendCommand } from './commands'
import { can, levelOf } from './selectors'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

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

const REACH_ID = 'party-reach'

/**
 * Which earlier press a new one replaces. Things added never replace each
 * other; something put on now does replace what was picked before.
 */
const kindOf = (body: PartyCommandBody): string | undefined => {
  switch (body.type) {
    case 'play':
    case 'pause':
      return 'play'
    case 'next':
    case 'previous':
    case 'setCurrent':
      return 'current'
    case 'enqueue':
      return body.payload.position === 'now' ? 'current' : undefined
    case 'remove':
    case 'move':
      return `${body.type}:${body.payload.uid}`
    default:
      return body.type
  }
}

/** Reads what a Retry would act on, to tell whether the room moved since. */
const watch = (body: PartyCommandBody): (() => boolean) => {
  const read = () => {
    const { code, playback, order } = partySessionStore.getState()
    const uid = playback?.uid
    const seen: Partial<Record<PartyCommandBody['type'], unknown>> = {
      play: [uid, playback?.status],
      pause: [uid, playback?.status],
      rate: [uid, playback?.rate],
      next: uid,
      previous: uid,
      setCurrent: uid,
      remove: body.type === 'remove' && order.includes(body.payload.uid),
    }
    return JSON.stringify([code, seen[body.type]])
  }
  const before = read()
  return () => read() !== before
}

/** The newest press of each kind. */
const latest = new Map<string, symbol>()
/** The kind the error on screen is about. */
let shown: string | undefined

const send = async (
  permissions: readonly PartyPermission[],
  body: PartyCommandBody,
  { isQuiet }: RequestOptions
): Promise<RequestOutcome> => {
  const kind = kindOf(body)
  const mine = Symbol(body.type)
  if (kind) {
    latest.set(kind, mine)
    if (shown === kind) dismissToast(REACH_ID)
  }
  const isSuperseded = () => kind !== undefined && latest.get(kind) !== mine
  const hasMovedOn = watch(body)
  const answer = await sendCommand(body)
  if (answer.isOk) return 'done'
  if (answer.status === 403 && answer.details?.permission) return 'blocked'
  if (isQuiet || !isUnreached(answer) || isSuperseded() || hasMovedOn())
    return 'failed'
  shown = kind
  // A position goes stale, and a clear needs to be asked about again.
  const isOnce = body.type === 'seek' || body.type === 'clear'
  toast({
    id: REACH_ID,
    kind: 'error',
    title: clientText('Could not reach the room'),
    action: isOnce
      ? undefined
      : {
          label: clientText('Retry'),
          run: () => {
            if (!isSuperseded() && !hasMovedOn())
              return request(permissions, body)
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
