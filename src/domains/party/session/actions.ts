/**
 * What a person can ask of the room from anywhere in the player.
 *
 * @module domains/party/session/actions
 * @remarks
 * Every action first checks what the person may do, with the same rules as the
 * server: an allowed one is sent, one to ask for becomes an ask, and a blocked
 * one opens the explanation instead of sending anything.
 */
import type { PartyPermission } from '@party/types'
import type { RoomControls } from '@player/services/room-session'
import type { QueueTransport } from '@player/services/transport'
import type { MediaItem, PlayerCommand } from '@player/types'
import { askRoom } from './asks'
import { type PartyCommandBody, sendCommand } from './commands'
import { resumeHere } from './player-bridge'
import { can, levelOf } from './selectors'
import { partySessionStore } from './store'
import { toPartyItem } from './to-party-item'

/** Most items one command may carry. */
const BATCH = 100

/** Does it, asks for it, or explains why it is off, whichever applies. */
const request = (
  permissions: readonly PartyPermission[],
  body: PartyCommandBody
) => {
  const state = partySessionStore.getState()
  const denied = permissions.find((name) => levelOf(state, name) === 'block')
  if (denied) partySessionStore.setState({ denied })
  else if (permissions.every((name) => can(state, name))) void sendCommand(body)
  else void askRoom(body)
}

/** Sends `body`, asks for it, or explains why this person may not. */
export const act = (
  permission: PartyPermission,
  body: PartyCommandBody
): void => {
  request([permission], body)
}

/** Controls of the room, for the player's buttons, keys and media session. */
export const roomControls: RoomControls = {
  play() {
    const { isHeld } = partySessionStore.getState()
    if (isHeld) resumeHere()
    else act('play', { type: 'play' })
  },
  pause: () => act('play', { type: 'pause' }),
  toggle() {
    const { playback } = partySessionStore.getState()
    if (playback?.status === 'playing') {
      if (partySessionStore.getState().isHeld) resumeHere()
      else roomControls.pause()
    } else roomControls.play()
  },
  seek: (position) =>
    act('seek', { type: 'seek', payload: { position: Math.max(0, position) } }),
  setRate: (rate) => act('rate', { type: 'rate', payload: { rate } }),
}

const enqueue = (items: readonly MediaItem[], isNext = false) => {
  // What the player lines up by itself is one person's preference.
  const wanted = items.filter((item) => item.origin !== 'auto')
  const mayPlaceNext = isNext && can(partySessionStore.getState(), 'order')
  for (let start = 0; start < wanted.length; start += BATCH) {
    act('add', {
      type: 'enqueue',
      payload: {
        items: wanted.slice(start, start + BATCH).map(toPartyItem),
        ...(mayPlaceNext && { position: 'next' as const }),
      },
    })
  }
}

/** Takes something out: always one's own, with permission anybody's. */
export const takeOut = (uid: string): void => {
  const state = partySessionStore.getState()
  const isOwn = state.items[uid]?.addedBy === state.userId
  const isCurrent = state.playback?.uid === uid
  const needed = [
    ...(isOwn ? [] : (['remove'] as const)),
    ...(isCurrent ? (['skip'] as const) : []),
  ]
  request(needed, { type: 'remove', payload: { uid } })
}

const send = (command: PlayerCommand): void => {
  switch (command.type) {
    case 'next':
    case 'previous':
      act('skip', { type: command.type })
      break
    case 'playNow':
    case 'enqueue':
      enqueue([command.item])
      break
    case 'enqueueMany':
      enqueue(command.items)
      break
    case 'playNext':
      enqueue([command.item], true)
      break
    case 'jumpTo':
      act('pick', { type: 'setCurrent', payload: { uid: command.uid } })
      break
    case 'remove':
      takeOut(command.uid)
      break
    case 'move':
      act('order', {
        type: 'move',
        payload: { uid: command.uid, toIndex: command.toIndex },
      })
      break
    default:
    // Emptying, shuffle, repeat and history belong to one's own queue.
  }
}

/** The player's queue commands, sent to the room. */
export const roomTransport: QueueTransport = {
  send,
  onRemote: () => () => {},
}
