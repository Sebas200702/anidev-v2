/**
 * Taking things out of the room's queue from its list, with Undo.
 *
 * @module domains/party/session/room-removal
 * @remarks
 * Somebody else's item and the whole queue are asked about first. Undo adds
 * the items again and moves them back with the room's own commands, so it is
 * offered only to who may add and, when the place needs it, reorder; the room
 * then counts them as added by whoever pressed Undo.
 */
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import type { PartyQueueItem } from '@party/schemas'
import { toPartyItem, toPlayerItem } from '@party/utils/to-party-item'
import { takeOut } from './actions'
import { act, request } from './request'
import { can, nameOf } from './selectors'
import { partySessionStore } from './store'
import { sayUndoFailed } from './undo-failed'
import { clientText } from '@shared/i18n/translate/client'

/** Most items one command may carry. */
const BATCH = 100

interface Taken {
  item: PartyQueueItem
  index: number
}

/**
 * `moves` are those adding alone would leave out of place.
 *
 * @returns `undefined` when they could not go back
 */
const planUndo = (taken: readonly Taken[], moves: readonly Taken[]) => {
  const state = partySessionStore.getState()
  if (!can(state, 'add') || taken.length === 0) return
  if (moves.length > 0 && !can(state, 'order')) return
  const { code } = state
  return async () => {
    if (partySessionStore.getState().code !== code) return
    if (!(await addBack(taken))) sayUndoFailed()
    else if (!(await moveBack(moves))) sayUndoFailed('order')
  }
}

/** Sent only with the permission, so an Undo never turns into an ask. */
const addBack = async (taken: readonly Taken[]): Promise<boolean> => {
  for (let start = 0; start < taken.length; start += BATCH) {
    const items = taken
      .slice(start, start + BATCH)
      .map(({ item }) => toPartyItem(toPlayerItem(item)))
    if (!can(partySessionStore.getState(), 'add')) return false
    const body = { type: 'enqueue' as const, payload: { items } }
    const sent = await request(['add'], body, { isQuiet: true })
    if (sent !== 'done') return false
  }
  return true
}

const moveBack = async (moves: readonly Taken[]): Promise<boolean> => {
  for (const { item, index } of moves) {
    if (!can(partySessionStore.getState(), 'order')) return false
    const payload = { uid: item.uid, toIndex: index }
    const body = { type: 'move' as const, payload }
    const sent = await request(['order'], body, { isQuiet: true })
    if (sent !== 'done') return false
  }
  return true
}

const sayRemoved = (title: string, undo?: () => unknown, detail?: string) =>
  toast({
    kind: 'removed',
    title,
    detail,
    action: undo && { label: clientText('Undo'), run: undo },
  })

/** The cross of a row: one's own goes at once. */
export const removeRoomItem = async (
  uid: string,
  anchor?: HTMLElement
): Promise<void> => {
  const state = partySessionStore.getState()
  const item = state.items[uid]
  if (!item) return
  if (item.addedBy !== state.userId) {
    const answer = await confirmAction({
      anchor,
      title: clientText('Take out {title}?', { title: item.title }),
      body: clientText('{name} added it.', {
        name: nameOf(state, item.addedBy ?? ''),
      }),
      confirmLabel: clientText('Take out'),
    })
    if (!answer || partySessionStore.getState().code !== state.code) return
  }
  const { order, playback } = partySessionStore.getState()
  const index = order.indexOf(uid)
  if (index === -1) return
  // The last one comes back to the end by itself; the others are moved.
  const moved = index === order.length - 1 ? [] : [{ item, index }]
  // What is on cannot come back to the second it was at.
  const undo =
    playback?.uid === uid ? undefined : planUndo([{ item, index }], moved)
  if ((await takeOut(uid)) === 'done')
    sayRemoved(clientText('Removed from the queue'), undo, item.title)
}

/** The "Clear" of the list: everything but what is on. */
export const clearRoomQueue = async (anchor?: HTMLElement): Promise<void> => {
  const { code, order, playback } = partySessionStore.getState()
  const total = order.filter((uid) => uid !== playback?.uid).length
  if (total === 0) return
  const answer = await confirmAction({
    anchor,
    title: clientText("Clear the room's queue?"),
    body: clientText(
      total === 1
        ? '{count} thing goes, for everyone.'
        : '{count} things go, for everyone.',
      { count: total }
    ),
    confirmLabel: clientText('Clear'),
  })
  const now = partySessionStore.getState()
  if (!answer || now.code !== code) return
  const current = now.playback?.uid
  const at = now.order.indexOf(current ?? '')
  const taken = now.order.flatMap((uid, index) => {
    const item = now.items[uid]
    return item && uid !== current ? [{ item, index }] : []
  })
  // What came before the current item has to be moved back in front of it.
  const undo = planUndo(
    taken,
    taken.filter(({ index }) => index < at)
  )
  if ((await act('remove', { type: 'clear' })) === 'done')
    sayRemoved(clientText('Room queue cleared'), undo)
}
