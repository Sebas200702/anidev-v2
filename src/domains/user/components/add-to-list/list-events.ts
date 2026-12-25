/**
 * Tells every form of a title what its list entry is now.
 *
 * @module domains/user/components/add-to-list/list-events
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** `undefined`: not in a list. */
type Listener = (status: UserListStatus | undefined) => void

const listeners = new Map<number, Set<Listener>>()

export const publishListStatus = (
  malId: number,
  status: UserListStatus | undefined
) => {
  for (const listener of listeners.get(malId) ?? []) listener(status)
}

/** @returns A disposer */
export const onListStatus = (malId: number, listener: Listener) => {
  const set = listeners.get(malId) ?? new Set<Listener>()
  listeners.set(malId, set.add(listener))
  return () => {
    set.delete(listener)
    if (set.size === 0) listeners.delete(malId)
  }
}
