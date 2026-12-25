/**
 * Brings things into the room: at the end, next, or right now.
 *
 * @module domains/party/session/enqueue
 */
import type { MediaItem } from '@player/types'
import { sayLinedUp } from './picks'
import { markSent, wasJustSent } from './recent'
import {
  act,
  request,
  type RequestOptions,
  type RequestOutcome,
} from './request'
import { can, levelOf } from './selectors'
import { settleQueue } from './settle-queue'
import { partySessionStore } from './store'
import { toPartyItem } from '@party/utils/to-party-item'

/** Most items one command may carry. */
const BATCH = 100

/** The worst of what the batches got back. */
const BY_WEIGHT = ['failed', 'blocked', 'asked', 'done'] as const

export const enqueue = async (
  items: readonly MediaItem[],
  isNext = false,
  options?: RequestOptions
): Promise<RequestOutcome> => {
  const state = partySessionStore.getState()
  // What comes along by itself (the rest of a playlist) is never asked for.
  const wanted =
    can(state, 'add') && can(state, 'pick')
      ? items
      : items.filter((item) => item.origin !== 'auto')
  const mayPlaceNext = isNext && can(state, 'order')
  const sent: Promise<RequestOutcome>[] = []
  for (let start = 0; start < wanted.length; start += BATCH) {
    sent.push(
      act(
        'add',
        {
          type: 'enqueue',
          payload: {
            items: wanted.slice(start, start + BATCH).map(toPartyItem),
            ...(mayPlaceNext && { position: 'next' as const }),
          },
        },
        options
      )
    )
  }
  const outcomes = await Promise.all(sent)
  return BY_WEIGHT.find((outcome) => outcomes.includes(outcome)) ?? 'blocked'
}

const place = (item: MediaItem): void => {
  const state = partySessionStore.getState()
  const queued = state.order.find(
    (uid) => state.items[uid]?.resourceId === item.resourceId
  )
  if (queued !== undefined) {
    void act('pick', { type: 'setCurrent', payload: { uid: queued } })
  } else if (!state.playback?.uid) {
    void enqueue([item])
  } else if (
    levelOf(state, 'pick') === 'block' &&
    levelOf(state, 'add') !== 'block'
  ) {
    void enqueue([item]).then((outcome) => {
      if (outcome === 'done') sayLinedUp()
    })
  } else {
    void request(['add', 'pick'], {
      type: 'enqueue',
      payload: { items: [toPartyItem(item)], position: 'now' },
    })
  }
}

/**
 * Replaces what the room is on with `item`.
 *
 * Someone who may add but not pick lines it up instead, and is told so.
 *
 * @returns `false` when they thought better of it
 */
export const putOn = async (item: MediaItem): Promise<boolean> => {
  const { items, playback } = partySessionStore.getState()
  const { resourceId } = item
  const isOn = items[playback?.uid ?? '']?.resourceId === resourceId
  if (isOn || wasJustSent(resourceId)) return true
  markSent(resourceId)
  const isReplacing = await settleQueue(resourceId)
  if (isReplacing === null) return false
  if (isReplacing) void act('remove', { type: 'clear' })
  place(item)
  return true
}
