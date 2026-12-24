/**
 * How long a media element has been stopped lately, over several stalls.
 *
 * @module domains/player/engines/audio/stall-budget
 * @remarks
 * A video that arrives slower than it plays never stalls for long: it moves a
 * few tenths and stops again, for minutes. Each stall alone looks fine; the
 * sum does not.
 */

/** Stalls older than this no longer count. */
const WINDOW_MS = 60_000

/** Adds up the stalls of one element. */
export const createStallBudget = (now: () => number = Date.now) => {
  let stalls: { from: number; to: number }[] = []
  let since: number | undefined
  return {
    /** The element stopped to load. */
    start() {
      since ??= now()
    },
    /** It moves again (or was paused). */
    end() {
      if (since !== undefined) stalls.push({ from: since, to: now() })
      since = undefined
    },
    /** Milliseconds stopped within the window, the current stall left out. */
    spent(): number {
      const oldest = now() - WINDOW_MS
      stalls = stalls.filter(({ to }) => to > oldest)
      return stalls.reduce((sum, { from, to }) => sum + to - from, 0)
    },
    /** Another source: its stalls are its own. */
    reset() {
      stalls = []
      since = undefined
    },
  }
}
