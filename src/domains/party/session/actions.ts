/**
 * What a person can ask of the room from anywhere in the player.
 *
 * @module domains/party/session/actions
 * @remarks
 * The player's controls and queue commands, translated into the room's. Every
 * one goes through `request.ts`: sent, asked for, or explained.
 */
import type { RoomControls } from '@player/services/room-session'
import type { QueueTransport } from '@player/services/transport'
import type { MediaItem, PlayerCommand } from '@player/types'
import { enqueue, putOn } from './enqueue'
import { resumeHere } from './player-bridge'
import { act, request } from './request'
import { partySessionStore } from './store'

/** Controls of the room, for the player's buttons, keys and media session. */
export const roomControls: RoomControls = {
  play() {
    const { isHeld, isAway } = partySessionStore.getState()
    if (isAway) return
    if (isHeld) resumeHere()
    else void act('play', { type: 'play' })
  },
  pause: () => act('play', { type: 'pause' }),
  toggle() {
    const { playback, isHeld, isAway } = partySessionStore.getState()
    if (isAway) return
    if (playback?.status === 'playing') {
      if (isHeld) resumeHere()
      else roomControls.pause()
    } else roomControls.play()
  },
  seek: (position) =>
    act('seek', { type: 'seek', payload: { position: Math.max(0, position) } }),
  setRate: (rate) => act('rate', { type: 'rate', payload: { rate } }),
}

/** Takes something out: always one's own, with permission anybody's. */
export const takeOut = (uid: string) => {
  const state = partySessionStore.getState()
  const isOwn = state.items[uid]?.addedBy === state.userId
  const isCurrent = state.playback?.uid === uid
  const needed = [
    ...(isOwn ? [] : (['remove'] as const)),
    ...(isCurrent ? (['skip'] as const) : []),
  ]
  return request(needed, { type: 'remove', payload: { uid } })
}

/** Whoever plays something sees it where everybody does. */
const goToRoom = async (): Promise<void> => {
  const { code } = partySessionStore.getState()
  const href = `/party/${code}`
  if (!code || window.location.pathname === href) return
  const { navigateTo } = await import('@player/components/MediaShell/browser')
  await navigateTo(href)
}

/** The last thing being put on; what comes along with it waits. */
let placing: Promise<boolean> | undefined

const play = (item: MediaItem): void => {
  const run = putOn(item)
  placing = run
  void run.then((isOn) => {
    if (placing === run) placing = undefined
    if (isOn) void goToRoom()
  })
}

/** Adds the rest of a playlist once its first song is on. */
const followUp = (items: readonly MediaItem[]): void => {
  if (!placing) void enqueue(items)
  else void placing.then((isOn) => (isOn ? enqueue(items) : undefined))
}

const send = (command: PlayerCommand): void => {
  switch (command.type) {
    case 'next':
    case 'previous':
      void act('skip', { type: command.type })
      break
    case 'playNow':
      play(command.item)
      break
    case 'enqueue':
      void enqueue([command.item])
      break
    case 'enqueueMany':
      followUp(command.items)
      break
    case 'playNext':
      void enqueue([command.item], true)
      break
    case 'jumpTo':
      void act('pick', { type: 'setCurrent', payload: { uid: command.uid } })
      break
    case 'remove':
      void takeOut(command.uid)
      break
    case 'move':
      void act('order', {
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
