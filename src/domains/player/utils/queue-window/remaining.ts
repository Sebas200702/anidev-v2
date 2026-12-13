/**
 * How many items of a context are still waiting to be queued.
 *
 * @module domains/player/utils/queue-window/remaining
 * @remarks
 * A tiny external store: the queue enqueuers publish it, the queue column
 * reads it to say "Loading more as you watch".
 */
const remainingByContext = new Map<string, number>()
const listeners = new Set<() => void>()
let version = 0

/** Records `count` items left to queue for `contextKey` (`0` clears it). */
export const setQueueRemaining = (contextKey: string, count: number): void => {
  const next = Math.max(0, Math.floor(count))
  if ((remainingByContext.get(contextKey) ?? 0) === next) return
  if (next === 0) remainingByContext.delete(contextKey)
  else remainingByContext.set(contextKey, next)
  version++
  for (const listener of listeners) listener()
}

/** @returns Items left to queue for `contextKey` (`0` when unknown). */
export const getQueueRemaining = (contextKey: string | undefined): number =>
  contextKey === undefined ? 0 : (remainingByContext.get(contextKey) ?? 0)

/** `useSyncExternalStore` subscription. */
export const subscribeQueueRemaining = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Snapshot that changes whenever any remaining count changes. */
export const getQueueRemainingVersion = (): number => version
