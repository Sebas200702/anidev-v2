import type {
  MediaItem,
  PlayerCommand,
  PlayerCommandBody,
  QueueState,
} from '@player/types'
import { applyCommand, createQueueState } from '@player/services/queue'

/** Builds a music item whose uid and resource id are `uid`. */
export const makeItem = (uid: string): MediaItem => ({
  uid,
  kind: 'music',
  resourceId: `music:${uid}`,
  title: uid,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 1, mode: 'audio' },
})

/** Wraps a command body in a test envelope. */
export const command = (body: PlayerCommandBody): PlayerCommand => ({
  ...body,
  id: 'cmd',
  actorId: 'tester',
  issuedAt: 0,
  baseRevision: 0,
})

/** Applies command bodies in order, starting from `state`. */
export const run = (
  bodies: PlayerCommandBody[],
  state: QueueState = createQueueState()
): QueueState =>
  bodies.reduce((current, body) => applyCommand(current, command(body)), state)

/** Queue with the given uids enqueued in order. */
export const queueOf = (...uids: string[]): QueueState =>
  run(uids.map((uid) => ({ type: 'enqueue', item: makeItem(uid) })))

/** Uid at the cursor, or `undefined` for an empty queue. */
export const currentOf = (state: QueueState): string | undefined =>
  state.playOrder[state.cursor]
