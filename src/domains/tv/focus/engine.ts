/**
 * Binds the remote to the page, once per visit.
 *
 * @module domains/tv/focus/engine
 * @remarks
 * Works on plain markup (see `./dom`). A key some component already handled
 * (`preventDefault`) is left alone, which is how the player takes the arrows
 * for seeking. The pointer keeps working beside it: nothing is hidden from it.
 */
import { goBack } from './back'
import { isChoice, isTextField } from './dom'
import { isDirection, readTvKey } from './keys'
import { focusFirst, moveFocus, rememberFocus } from './navigator'
import { restoreRow, restoreSpot, saveRow, saveSpot } from './restore'
import type { Direction } from './types'

/** Left and right belong to the text while the caret can still move. */
const isMovingCaret = (direction: Direction): boolean => {
  const field = document.activeElement
  if (!isTextField(field)) return false
  if (direction === 'up' || direction === 'down') return false
  // `email` and `number` fields do not say where the caret is.
  const { selectionStart, selectionEnd, value } = field
  if (selectionStart === null) return value !== ''
  return direction === 'left'
    ? selectionStart > 0
    : selectionEnd !== value.length
}

const navigate = (href: string): void => {
  void import('astro:transitions/client').then((router) =>
    router.navigate(href)
  )
}

const onKeyDown = (event: KeyboardEvent): void => {
  if (event.defaultPrevented) return
  const key = readTvKey(event)
  if (isDirection(key)) {
    if (isMovingCaret(key)) return
    event.preventDefault()
    moveFocus(key, event.repeat)
  } else if (key === 'enter' && isChoice(document.activeElement)) {
    event.preventDefault()
    if (!event.repeat) document.activeElement.click()
  } else if (key === 'back') {
    // Backspace erases while typing; the other names of Back still go back.
    if (event.key === 'Backspace' && isTextField(document.activeElement)) return
    if (!event.repeat && goBack(navigate)) event.preventDefault()
  }
}

/** Starts the engine; safe to call again. */
export const startTvFocus = (): void => {
  const root = document.documentElement
  if (root.dataset.tvFocus !== undefined) return
  let isReturning = false
  let isSettled = false
  const settle = () => {
    root.dataset.tvFocus = ''
    // The load of the page left behind can arrive late, over this one: the
    // second one must not take the focus from where the viewer already is.
    if (isSettled && document.activeElement !== document.body) return
    isSettled = true
    const isRestored = isReturning && restoreSpot(location.pathname)
    if (!isRestored && !restoreRow()) focusFirst()
  }
  document.addEventListener('keydown', onKeyDown)
  document.addEventListener('focusin', ({ target }) => {
    if (target instanceof HTMLElement) rememberFocus(target)
  })
  document.addEventListener('astro:before-preparation', (event) => {
    const { from } = event as Event & { from: URL }
    saveSpot(from.pathname, document.activeElement as HTMLElement | null)
    saveRow(document.activeElement)
  })
  // Each swap starts a page: how it was reached holds until the next one.
  document.addEventListener('astro:before-swap', (event) => {
    const { navigationType } = event as Event & { navigationType: string }
    isReturning = navigationType === 'traverse'
    isSettled = false
  })
  document.addEventListener('astro:page-load', settle)
  settle()
}
