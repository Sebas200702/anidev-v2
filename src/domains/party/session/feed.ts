/**
 * Takes every event of the stream into the room state, the player, the chat
 * and the toaster.
 *
 * @module domains/party/session/feed
 */
import { type RoomAction, updateRoom } from '@player/services/room-session'
import { isOwnDoing, showActivity } from './activity'
import { feedAsk } from './asks'
import { describeEvent } from './describe'
import type { RoomEvent } from './event-types'
import { keepMoment, tellMessage } from './notices'
import { applyToPlayer } from './player-bridge'
import { endedLast, goOnAfter } from './queue-end'
import { reduceEvent } from './reduce'
import { permissionsOf, selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

const SHARED_ACTIONS: readonly RoomAction[] = ['play', 'skip', 'seek', 'rate']

/** Tells the player's surfaces who is here and what is locked. */
const describeRoom = (state: PartySessionState) => {
  const me = selectMe(state)
  const levels = me && permissionsOf(me, state)
  updateRoom({
    name: state.name,
    people: state.members.map(({ userId, name, avatar }) => ({
      id: userId,
      name,
      avatar,
    })),
    locked: SHARED_ACTIONS.filter(
      (action) => levels && levels[action] !== 'allow'
    ),
    off: SHARED_ACTIONS.filter((action) => levels?.[action] === 'block'),
  })
}

/** The cut of the episode everybody's player has to match. */
const versionOf = ({ playback }: PartySessionState) =>
  playback?.uid && playback.version
    ? { uid: playback.uid, ...playback.version }
    : null

/** Pausing and skipping would bury the conversation. */
const isWorthKeeping = (event: RoomEvent) =>
  event.type === 'members' ||
  (event.type === 'command' &&
    ['enqueue', 'setCurrent'].includes(event.data.type))

/** The queue comes with a playback event right behind, or with none. */
const SETTLE_MS = 200

const markReady = (code: string | null) => {
  const state = partySessionStore.getState()
  if (state.code === code && !state.isReady)
    partySessionStore.setState({ isReady: true })
}

/** Handles one event of the stream. */
export const feedEvent = (event: RoomEvent): void => {
  if (event.type === 'ask') {
    feedAsk(event.data)
    return
  }
  const before = partySessionStore.getState()
  const after = reduceEvent(before, event)
  if (after === before) return
  partySessionStore.setState(after)
  if (after.playback !== before.playback)
    updateRoom({
      isWaiting: after.playback?.status === 'loading',
      version: versionOf(after),
    })
  if (event.type === 'room' || event.type === 'members') describeRoom(after)
  // The snapshot's queue comes with a playback event only when there is one.
  if (event.type === 'queue') {
    queueMicrotask(flushToPlayer)
    setTimeout(markReady, SETTLE_MS, after.code)
  } else applyToPlayer(after, before)
  const last = endedLast(before, after, event)
  if (last) goOnAfter(last)
  if (
    event.type === 'chat' &&
    event.data.action === 'message' &&
    event.data.message.userId !== after.userId
  )
    tellMessage(event.data.message)
  const notice = describeEvent(before, event)
  if (!notice) return
  if (!isOwnDoing(before, event)) {
    const actor = before.members.find(({ userId }) => userId === notice.actorId)
    showActivity(notice.text, actor?.avatar)
  }
  if (isWorthKeeping(event)) keepMoment(notice.text)
}

/** Shows the current room in the player, whatever it showed before. */
export const flushToPlayer = (): void => {
  const state = partySessionStore.getState()
  if (state.code) applyToPlayer(state, { ...state, items: {}, playback: null })
}
