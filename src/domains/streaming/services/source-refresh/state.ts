/**
 * In-process state shared by the source refresher: in-flight requests,
 * attempt timestamps and follower bookkeeping.
 *
 * @module domains/streaming/services/source-refresh/state
 */

export const inFlight = new Map<number, Promise<boolean>>()
export const lastAttemptAt = new Map<number, number>()
export const lastComplete = new Map<number, boolean>()
export const following = new Set<number>()

/** Clears in-flight and attempt state (intended for unit tests). */
export const resetSourceRefresher = (): void => {
  inFlight.clear()
  lastAttemptAt.clear()
  lastComplete.clear()
  following.clear()
}
