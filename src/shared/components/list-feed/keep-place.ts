/**
 * Goes back to where a list was left once its parts are loaded again.
 *
 * @module shared/components/list-feed/keep-place
 * @remarks
 * The router jumps there as the page arrives, but a list that holds only its
 * first part is too short, so the jump is clamped.
 */
import { readTop } from './memory'

/** What says the person is moving on their own. */
const MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

/**
 * Notes the place now; call the result when the list has grown.
 *
 * @returns Scrolls there, unless the person acted meanwhile
 */
export const keepPlace = (): (() => void) => {
  const top = readTop()
  let moved = false
  const note = () => (moved = true)
  for (const name of MOVES)
    window.addEventListener(name, note, { passive: true })

  return () => {
    for (const name of MOVES) window.removeEventListener(name, note)
    // Looked up late: a navigation replaces `#app`.
    const scroller = document.getElementById('app')
    if (!moved && scroller && top !== null && scroller.scrollTop < top)
      scroller.scrollTop = top
  }
}
