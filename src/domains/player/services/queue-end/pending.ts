/**
 * The sequel "Next season" is about to start, waiting for the viewer.
 *
 * @module domains/player/services/queue-end/pending
 * @remarks
 * A tiny external store: the notice component subscribes to it. Nothing is
 * queued until {@link playPendingNext} runs (Play now or the countdown ending);
 * {@link cancelPendingNext} drops it and the player stops.
 */
import type { dispatch } from '@player/commands'
import { markAuto } from '@player/services/queue'
import type { MediaItem } from '@player/types'

/** A sequel waiting for the viewer's go-ahead. */
export interface PendingNext {
  kind: 'episode' | 'manga'
  title: string
  /** Episode 1 or chapter 1 of the sequel. */
  items: MediaItem[]
  send: typeof dispatch
}

let pending: PendingNext | undefined
const listeners = new Set<() => void>()

const set = (next: PendingNext | undefined) => {
  pending = next
  for (const listener of listeners) listener()
}

export const getPendingNext = (): PendingNext | undefined => pending

export const subscribePendingNext = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Shows the notice; a second end of the same title does not stack. */
export const setPendingNext = (next: PendingNext): void => {
  if (pending?.items[0]?.uid === next.items[0]?.uid) return
  set(next)
}

/** Queues the sequel and plays it. */
export const playPendingNext = (): void => {
  const current = pending
  if (!current) return
  set(undefined)
  current.send({ type: 'enqueueMany', items: current.items.map(markAuto) })
  current.send({ type: 'next', reason: 'user' })
}

/** Drops the notice: nothing is queued. */
export const cancelPendingNext = (): void => {
  if (pending) set(undefined)
}
