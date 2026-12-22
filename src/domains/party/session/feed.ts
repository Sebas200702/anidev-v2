/**
 * Takes every event of the stream into the room state, the player and the
 * passing lines.
 *
 * @module domains/party/session/feed
 */
import { type RoomAction, updateRoom } from '@player/services/room-session'
import { feedAsk } from './asks'
import { describeEvent } from './describe'
import type { RoomEvent } from './event-types'
import { tell, tellMessage } from './notices'
import { applyToPlayer } from './player-bridge'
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
    // What has to be asked for stays pressable: the press is the ask.
    locked: levels
      ? SHARED_ACTIONS.filter((action) => levels[action] === 'block')
      : [],
  })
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
  if (event.type === 'room' || event.type === 'members') describeRoom(after)
  // The snapshot's queue comes with a playback event only when there is one.
  if (event.type === 'queue') queueMicrotask(flushToPlayer)
  else applyToPlayer(after, before)
  if (
    event.type === 'chat' &&
    event.data.action === 'message' &&
    event.data.message.userId !== after.userId
  )
    tellMessage(event.data.message)
  const notice = describeEvent(before, event)
  if (notice) tell(notice.text, notice.actorId)
}

/** Shows the current room in the player, whatever it showed before. */
export const flushToPlayer = (): void => {
  const state = partySessionStore.getState()
  if (state.code) applyToPlayer(state, { ...state, items: {}, playback: null })
}
