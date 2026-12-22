/**
 * Takes every event of the stream into the room state, the player and the
 * passing lines.
 *
 * @module domains/party/session/feed
 */
import { updateRoom } from '@player/services/room-session'
import type { RoomAction } from '@player/services/room-session'
import { describeEvent } from './describe'
import type { RoomEvent } from './event-types'
import { applyToPlayer } from './player-bridge'
import { reduceEvent } from './reduce'
import { can, permissionsOf, selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

const NOTICE_MS = 4500
const ASK_MS = 20_000
const MAX_NOTICES = 3

const SHARED_ACTIONS: readonly RoomAction[] = ['play', 'skip', 'seek', 'rate']

/** Tells the player's surfaces who is here and what is locked. */
const describeRoom = (state: PartySessionState) => {
  const me = selectMe(state)
  const allowed = me ? permissionsOf(me, state) : []
  updateRoom({
    name: state.name,
    people: state.members.map(({ userId, name, avatar }) => ({
      id: userId,
      name,
      avatar,
    })),
    locked: me
      ? SHARED_ACTIONS.filter((action) => !allowed.includes(action))
      : [],
  })
}

const dropLater = (key: 'notices' | 'asks', id: string, ms: number) =>
  setTimeout(() => {
    partySessionStore.setState((state) => ({
      [key]: state[key].filter((entry) => entry.id !== id),
    }))
  }, ms)

const addNotice = (notice: { actorId: string; text: string }) => {
  const id = crypto.randomUUID()
  partySessionStore.setState((state) => ({
    notices: [...state.notices, { id, ...notice }].slice(-MAX_NOTICES),
  }))
  dropLater('notices', id, NOTICE_MS)
}

const addAsk = (event: Extract<RoomEvent, { type: 'ask' }>) => {
  const { userId, permission } = event.data
  const state = partySessionStore.getState()
  if (userId === state.userId || !can(state, permission)) return
  const id = crypto.randomUUID()
  partySessionStore.setState({
    asks: [
      ...state.asks.filter((ask) => ask.userId !== userId),
      { id, userId, permission },
    ],
  })
  dropLater('asks', id, ASK_MS)
}

/** Handles one event of the stream. */
export const feedEvent = (event: RoomEvent): void => {
  if (event.type === 'ask') return addAsk(event)
  const before = partySessionStore.getState()
  const after = reduceEvent(before, event)
  if (after === before) return
  partySessionStore.setState(after)
  if (event.type === 'room' || event.type === 'members') describeRoom(after)
  // The snapshot's queue comes with a playback event only when there is one.
  if (event.type === 'queue') queueMicrotask(flushToPlayer)
  else applyToPlayer(after, before)
  const notice = describeEvent(before, event)
  if (notice) addNotice(notice)
}

/** Shows the current room in the player, whatever it showed before. */
export const flushToPlayer = (): void => {
  const state = partySessionStore.getState()
  if (state.code) applyToPlayer(state, { ...state, items: {}, playback: null })
}
