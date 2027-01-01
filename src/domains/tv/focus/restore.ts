/**
 * Puts the focus back where it was when Back returns to a page.
 *
 * @module domains/tv/focus/restore
 */
import { getFocusables, reveal } from './dom'

const STORAGE_KEY = 'anidev:tv:focus'

interface Spot {
  /** Link of the element; empty for a button. */
  href: string
  /** Place among the focusable elements of the page. */
  index: number
}

const read = (): Record<string, Spot> => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

const hrefOf = (element: HTMLElement): string =>
  element.getAttribute('href') ?? ''

/** Keeps the place of the focused element for this page. */
export const saveSpot = (path: string, element: HTMLElement | null): void => {
  const index = element ? getFocusables(document.body).indexOf(element) : -1
  if (!element || index < 0) return
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...read(), [path]: { href: hrefOf(element), index } })
    )
  } catch {
    // Without storage the page just starts at its first element.
  }
}

/**
 * Focuses the element kept for this page. The same link may be in two rails
 * and rails may load late, so the one closest to the kept place wins.
 *
 * @returns Whether it was found
 */
export const restoreSpot = (path: string): boolean => {
  const spot = read()[path]
  if (!spot) return false
  const [found] = getFocusables(document.body)
    .map((element, index) => ({
      element,
      distance: Math.abs(index - spot.index),
    }))
    .filter(({ element }) => hrefOf(element) === spot.href)
    .toSorted((a, b) => a.distance - b.distance)
  if (!found) return false
  found.element.focus({ preventScroll: true })
  reveal(found.element, true)
  return true
}
