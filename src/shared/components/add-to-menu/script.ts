/**
 * Closing rules of the "Add to" menus.
 *
 * @module shared/components/add-to-menu/script
 * @remarks
 * The menu is a native `<details>`; this only closes it. A press outside,
 * Escape (focus goes back to the summary) or picking "Queue" closes it; the
 * list form inside keeps it open while the viewer picks a status. Listens on
 * `window` in the capture phase, ahead of the queue button's own handler,
 * which stops the click from going further.
 */

const OPEN_MENUS = 'details[data-add-to-menu][open]'

const onClick = (event: MouseEvent): void => {
  const target = event.target instanceof Element ? event.target : null
  for (const menu of document.querySelectorAll<HTMLDetailsElement>(
    OPEN_MENUS
  )) {
    const isInside = target ? menu.contains(target) : false
    const isQueuePick = Boolean(target?.closest('[data-queue-add]'))
    if (!isInside || isQueuePick) menu.open = false
  }
}

const onKeyDown = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape') return
  for (const menu of document.querySelectorAll<HTMLDetailsElement>(
    OPEN_MENUS
  )) {
    const hadFocus = menu.contains(document.activeElement)
    menu.open = false
    if (hadFocus) menu.querySelector('summary')?.focus()
  }
}

/**
 * Starts the closing rules for every menu on the page.
 *
 * @returns A function that stops them.
 */
export const initAddToMenus = (): (() => void) => {
  globalThis.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKeyDown)
  return () => {
    globalThis.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKeyDown)
  }
}
