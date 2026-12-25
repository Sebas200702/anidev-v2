/**
 * The player's "Add to queue" in a room, answering what really happened.
 *
 * @module domains/party/session/room-add
 */
import type { RoomAddResult } from '@player/services/room-session'
import type { MediaItem } from '@player/types'
import { enqueue } from './enqueue'
import { request } from './request'
import { partySessionStore } from './store'

/** Takes out what was added, except what is on by now. */
const takeBack = (code: string | null, items: readonly MediaItem[]) => {
  for (const { uid } of items) {
    const state = partySessionStore.getState()
    const { playback, userId } = state
    const adder = state.items[uid]?.addedBy
    if (state.code !== code || playback?.uid === uid) continue
    // Not in the picture yet still means it was added by this person.
    if (adder === undefined || adder === userId)
      void request([], { type: 'remove', payload: { uid } })
  }
}

export const roomAdd = async (
  items: readonly MediaItem[],
  isNext: boolean
): Promise<RoomAddResult> => {
  const { code } = partySessionStore.getState()
  const outcome = await enqueue(items, isNext, { isQuiet: true })
  if (outcome !== 'done') return { outcome }
  return { outcome: 'added', undo: () => takeBack(code, items) }
}
