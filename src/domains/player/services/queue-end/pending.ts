/**
 * The sequel "Next season" is about to start, waiting for the viewer.
 *
 * @module domains/player/services/queue-end/pending
 * @remarks
 * A tiny external store: the notice component subscribes to it. Nothing is
 * queued until {@link playPendingNext} runs (Play now or the countdown ending);
 * {@link cancelPendingNext} drops it and the player stops. A notice that
 * carries `timing` is driven by the playhead (shown before the episode ends):
 * its owner plays it when the video ends, so it runs no timer of its own.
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
  /** Set when the countdown follows the playhead instead of a timer. */
  timing?: { seconds: number; remaining: number }
  /** Called when the viewer cancels (not when it is only hidden). */
  onCancel?: () => void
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

/** Shows or refreshes a playhead-driven notice. */
export const schedulePendingNext = (
  next: PendingNext,
  timing: NonNullable<PendingNext['timing']>
): void => {
  const same = pending?.items[0]?.uid === next.items[0]?.uid
  set({ ...(same && pending ? pending : next), timing })
}

/** Hides the notice without it counting as a cancel. */
export const clearPendingNext = (): void => {
  if (pending) set(undefined)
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
  const current = pending
  if (!current) return
  set(undefined)
  current.onCancel?.()
}
