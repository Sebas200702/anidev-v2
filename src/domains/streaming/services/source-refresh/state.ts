/**
 * In-process state shared by the source refresher: in-flight requests,
 * attempt timestamps and follower bookkeeping.
 *
 * @module domains/streaming/services/source-refresh/state
 */

/** Mutable collections keyed by episode id, held in one object. */
export const refreshState = {
  inFlight: new Map<number, Promise<boolean>>(),
  lastAttemptAt: new Map<number, number>(),
  lastComplete: new Map<number, boolean>(),
  following: new Set<number>(),
}

/** Clears in-flight and attempt state (intended for unit tests). */
export const resetSourceRefresher = (): void => {
  refreshState.inFlight.clear()
  refreshState.lastAttemptAt.clear()
  refreshState.lastComplete.clear()
  refreshState.following.clear()
}
