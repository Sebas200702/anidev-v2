/**
 * Dock handoff: the moment between a play click and its player page.
 *
 * @module domains/player/utils/dock-handoff/util
 * @remarks
 * A song card starts playback inside the click (so audio may start), then
 * navigates to the song's player page. Until that page arrives the current
 * page has no dock for the song, which would show the mini-player for an
 * instant before the big player. While a handoff is pending the layer stays
 * hidden instead. The next page load ends it; a timeout ends it too, so a
 * failed navigation still shows the mini-player.
 */

/** Longest wait for the player page before the mini-player shows anyway. */
export const DOCK_HANDOFF_TIMEOUT_MS = 8000

let timer: ReturnType<typeof setTimeout> | undefined
let isPending = false
const listeners = new Set<() => void>()

/** Whether a click is on its way to the player page. */
export const isDockHandoffPending = (): boolean => isPending

/** Ends the handoff and tells the listeners; a no-op when none is pending. */
export const endDockHandoff = (): void => {
  clearTimeout(timer)
  timer = undefined
  if (!isPending) return
  isPending = false
  for (const listener of listeners) listener()
}

/** Starts a handoff: the player page is on its way. */
export const beginDockHandoff = (): void => {
  clearTimeout(timer)
  isPending = true
  timer = setTimeout(endDockHandoff, DOCK_HANDOFF_TIMEOUT_MS)
}

/**
 * Calls `listener` whenever a handoff ends (so the layer mode is resolved
 * again).
 *
 * @returns The unsubscribe
 */
export const onDockHandoffEnd = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
