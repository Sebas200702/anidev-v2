/**
 * Keeps the keyboard somewhere useful when the toast holding it leaves.
 *
 * @module shared/components/toaster/focus
 */
const CARD = '[data-toast-id]'

/** What had the focus before it entered the toaster. */
let origin: HTMLElement | undefined
let isMoving = false

export const rememberOrigin = (list: HTMLElement, from: Node | null) => {
  if (isMoving || list.contains(from)) return
  origin = from instanceof HTMLElement ? from : undefined
}

const canTakeFocus = (node: HTMLElement) =>
  node.isConnected &&
  !node.closest('[hidden], [inert]') &&
  (node.checkVisibility?.({ visibilityProperty: true }) ?? true)

const cards = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>(CARD),
]

/**
 * Call before drawing the list.
 *
 * @returns What to call afterwards; it does nothing unless the focused card
 * left, so focus is never taken from outside the toaster
 */
export const holdFocus = (list: HTMLElement): (() => void) => {
  const active = document.activeElement
  const card = list.contains(active) ? active?.closest<HTMLElement>(CARD) : null
  if (!card) return () => {}
  const index = cards(list).indexOf(card)
  return () => {
    if (card.isConnected) return
    const now = cards(list)
    const next =
      now.find(({ dataset }) => dataset.toastId === card.dataset.toastId) ??
      now[index]
    const target =
      next?.querySelector<HTMLElement>('[data-toast-action]') ??
      next?.querySelector<HTMLElement>('[data-toast-close]') ??
      (origin && canTakeFocus(origin) ? origin : undefined)
    isMoving = true
    target?.focus({ preventScroll: true })
    isMoving = false
  }
}
