/**
 * Brings things into the room: at the end, next, or right now.
 *
 * @module domains/party/session/enqueue
 */
import type { MediaItem } from '@player/types'
import { tell } from './notices'
import { act, request } from './request'
import { can, levelOf } from './selectors'
import { partySessionStore } from './store'
import { toPartyItem } from './to-party-item'

/** Most items one command may carry. */
const BATCH = 100

export const enqueue = (items: readonly MediaItem[], isNext = false): void => {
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

/**
 * Replaces what the room is on with `item`.
 *
 * Someone who may add but not pick lines it up instead, and is told so.
 */
export const putOn = (item: MediaItem): void => {
  const state = partySessionStore.getState()
  const queued = state.order.find(
    (uid) => state.items[uid]?.resourceId === item.resourceId
  )
  if (queued !== undefined) {
    act('pick', { type: 'setCurrent', payload: { uid: queued } })
  } else if (!state.playback?.uid) {
    enqueue([item])
  } else if (
    levelOf(state, 'pick') === 'block' &&
    levelOf(state, 'add') !== 'block'
  ) {
    enqueue([item])
    tell('Added to the queue. Someone else picks what plays.')
  } else {
    request(['add', 'pick'], {
      type: 'enqueue',
      payload: { items: [toPartyItem(item)], position: 'now' },
    })
  }
}
