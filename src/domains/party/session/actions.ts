/**
 * What a person can ask of the room from anywhere in the player.
 *
 * @module domains/party/session/actions
 * @remarks
 * Every action first checks what the person may do, with the same rules as the
 * server. A refusal opens the explanation instead of sending anything.
 */
import type { PartyPermission } from '@party/types'
import type { RoomControls } from '@player/services/room-session'
import type { QueueTransport } from '@player/services/transport'
import type { MediaItem, PlayerCommand } from '@player/types'
import { type PartyCommandBody, sendCommand } from './commands'
import { resumeHere } from './player-bridge'
import { can } from './selectors'
import { partySessionStore } from './store'
import { toPartyItem } from './to-party-item'

/** Most items one command may carry. */
const BATCH = 100

/** Sends `body`, or explains why this person may not. */
export const act = (
  permission: PartyPermission,
  body: PartyCommandBody
): void => {
  if (can(partySessionStore.getState(), permission)) void sendCommand(body)
  else partySessionStore.setState({ denied: permission })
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
  const needed: PartyPermission[] = [
    ...(isOwn ? [] : (['remove'] as const)),
    ...(isCurrent ? (['skip'] as const) : []),
  ]
  const denied = needed.find((permission) => !can(state, permission))
  if (denied) partySessionStore.setState({ denied })
  else void sendCommand({ type: 'remove', payload: { uid } })
}

const send = (command: PlayerCommand): void => {
  switch (command.type) {
    case 'next':
      return act('skip', { type: 'next' })
    case 'previous':
      return act('skip', { type: 'previous' })
    case 'playNow':
    case 'enqueue':
      return enqueue([command.item])
    case 'enqueueMany':
      return enqueue(command.items)
    case 'playNext':
      return enqueue([command.item], true)
    case 'jumpTo':
      return act('pick', {
        type: 'setCurrent',
        payload: { uid: command.uid },
      })
    case 'remove':
      return takeOut(command.uid)
    case 'move':
      return act('order', {
        type: 'move',
        payload: { uid: command.uid, toIndex: command.toIndex },
      })
    default:
    // Emptying, shuffle, repeat and history belong to one's own queue.
  }
}

/** The player's queue commands, sent to the room. */
export const roomTransport: QueueTransport = {
  send,
  onRemote: () => () => {},
}
