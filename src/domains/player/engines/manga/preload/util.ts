/**
 * Pure preload-window logic: which pages stay loaded around the reader.
 *
 * @module domains/player/engines/manga/preload/util
 */
import { PRELOAD_AHEAD, PRELOAD_BEHIND } from '../constants'

/** Page indices to keep loaded: `behind` before, `ahead` after `position`. */
export const preloadWindow = (
  position: number,
  count: number,
  ahead: number = PRELOAD_AHEAD,
  behind: number = PRELOAD_BEHIND
): number[] => {
  if (count <= 0) return []
  const from = Math.max(0, position - behind)
  const to = Math.min(count - 1, position + ahead)
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

/** Pages entering and leaving the window between two positions. */
export const diffWindow = (
  previous: readonly number[],
  next: readonly number[]
): { load: number[]; release: number[] } => ({
  load: next.filter((index) => !previous.includes(index)),
  release: previous.filter((index) => !next.includes(index)),
})

/** Pages loaded from the start up to the end of the window. */
export const bufferedPages = (position: number, count: number): number => {
  const window = preloadWindow(position, count)
  return window.length > 0 ? window[window.length - 1] + 1 : 0
}
