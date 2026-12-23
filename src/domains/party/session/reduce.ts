/**
 * Applies one event of the stream to the room state.
 *
 * @module domains/party/session/reduce
 * @remarks
 * Pure. The server is the authority: a command's result is copied, never
 * recomputed. The stream subscribes before it reads the snapshot, so a command
 * already contained in the snapshot can arrive after it; its revision tells.
 */
import type { PartyQueueItem } from '@party/schemas'
import type { CommandData, RoomEvent } from './event-types'
import { reduceChat } from './reduce-chat'
import { reduceMembers } from './reduce-members'
import type { PartySessionState } from './types'

const pickItems = (
  known: Readonly<Record<string, PartyQueueItem>>,
  order: readonly string[]
) =>
  Object.fromEntries(
    order.flatMap((uid) => (known[uid] ? [[uid, known[uid]]] : []))
  )

const reduceCommand = (
  state: PartySessionState,
  revision: number,
  { payload, playback, queue }: CommandData
): PartySessionState => {
  if (revision <= state.revision) return state
  const next = { ...state, revision, playback: playback ?? state.playback }
  if (!queue) return next
  const added = Object.fromEntries(
    (payload?.items ?? []).map((item) => [item.uid, item])
  )
  return {
    ...next,
    order: queue.order,
    items: pickItems({ ...state.items, ...added }, queue.order),
  }
}

export const reduceEvent = (
  state: PartySessionState,
  event: RoomEvent
): PartySessionState => {
  switch (event.type) {
    case 'room':
      return {
        ...state,
        name: event.data.name ?? state.name,
        rolePermissions: event.data.rolePermissions,
        chatMode: event.data.chatMode,
      }
    case 'chat':
      return reduceChat(state, event.data)
    case 'members':
      return reduceMembers(state, event.data)
    case 'queue':
      return {
        ...state,
        revision: event.revision,
        order: event.data.items.map(({ uid }) => uid),
        items: Object.fromEntries(
          event.data.items.map((item) => [item.uid, item])
        ),
        // A stored playback state follows in its own event, if there is one.
        playback: null,
      }
    case 'playback':
      if (event.revision < state.revision) return state
      return { ...state, revision: event.revision, playback: event.data }
    case 'command':
      return reduceCommand(state, event.revision, event.data)
    case 'closed':
      return { ...state, ending: event.data.reason }
    case 'ask':
      return state
  }
}
