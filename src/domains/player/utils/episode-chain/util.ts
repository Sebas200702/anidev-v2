/**
 * Counts the episodes that played one after the other by themselves.
 *
 * @module domains/player/utils/episode-chain/util
 * @remarks
 * Kept at module level: every episode is a page of its own, and the shell and
 * its scripts outlive the page. An episode the viewer started counts as 1;
 * one the player started right after the last counts one more.
 */

let count = 0
let isAuto = false
let lastKey: string | undefined

/** The next episode that mounts was started by the player, not the viewer. */
export const markAutoAdvance = (): void => {
  isAuto = true
}

/** The viewer is there: the next count starts over. */
export const resetChain = (): void => {
  count = 0
  isAuto = false
  lastKey = undefined
}

/**
 * An episode begins. Asking again for the same `key` (the overlay mounting
 * twice for one episode) changes nothing.
 *
 * @returns How many episodes are in the chain, this one included
 */
export const enterEpisode = (key: string): number => {
  if (key === lastKey) return count
  lastKey = key
  count = isAuto ? count + 1 : 1
  isAuto = false
  return count
}

/** Whether to ask if the viewer is still there instead of going on. */
export const shouldAskStillThere = (chain: number, after: number): boolean =>
  after > 0 && chain >= after
