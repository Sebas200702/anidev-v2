/**
 * Moves the focus of the page with the arrow keys.
 *
 * @module domains/tv/focus/navigator
 */
import { getFocusables, getScope, getZone, reveal } from './dom'
import { pickNext } from './spatial'
import type { Direction } from './types'

/** Last element in focus of each zone. */
const memory = new WeakMap<HTMLElement, HTMLElement>()

/** Remembers the focused element for its zone. */
export const rememberFocus = (element: HTMLElement): void => {
  const zone = getZone(element)
  if (zone) memory.set(zone, element)
}

const focusOn = (element: HTMLElement, isFast: boolean): void => {
  element.focus({ preventScroll: true })
  reveal(element, isFast)
}

/** The page, the choice or the element a zone is about. */
const isPreferred = (element: HTMLElement): boolean =>
  'tvPrefer' in element.dataset ||
  element.matches('[aria-current],[aria-checked="true"]')

/** Where the focus lands on entering a zone through `reached`. */
const getEntry = (
  reached: HTMLElement,
  candidates: readonly HTMLElement[]
): HTMLElement => {
  const zone = getZone(reached)
  if (!zone) return reached
  const last = memory.get(zone)
  if (last && candidates.includes(last)) return last
  return (
    candidates.find(
      (element) => zone.contains(element) && isPreferred(element)
    ) ?? reached
  )
}

/**
 * Focuses the preferred element of the scope, or the first one of its
 * content (the navigation is not why the page was opened).
 *
 * @returns Whether there was anything to focus
 */
export const focusFirst = (doc: Document = document): boolean => {
  const candidates = getFocusables(getScope(doc))
  const target =
    candidates.find((element) => 'tvPrefer' in element.dataset) ??
    candidates.find((element) => element.closest('main')) ??
    candidates[0]
  if (!target) return false
  // The page opens on its title: only what is cut comes into view.
  target.focus({ preventScroll: true })
  reveal(target, true, 'nearest')
  return true
}

const pickElement = (
  from: HTMLElement,
  candidates: readonly HTMLElement[],
  direction: Direction
): HTMLElement | undefined =>
  candidates[
    pickNext(
      from.getBoundingClientRect(),
      candidates.map((element) => element.getBoundingClientRect()),
      direction
    )
  ]

/**
 * Moves the focus one step.
 *
 * @param isFast - The key is held down
 * @returns Whether the focus moved
 */
export const moveFocus = (
  direction: Direction,
  isFast = false,
  doc: Document = document
): boolean => {
  const candidates = getFocusables(getScope(doc))
  const current = doc.activeElement as HTMLElement | null
  if (!current || !candidates.includes(current)) return focusFirst(doc)

  const zone = getZone(current)
  const others = candidates.filter((element) => element !== current)
  const inside = others.filter((element) => zone?.contains(element))
  const isAcross = direction === 'left' || direction === 'right'
  const near = zone && pickElement(current, inside, direction)
  if (near) {
    focusOn(near, isFast)
    return true
  }
  if (zone?.dataset.tvZone === (isAcross ? 'row' : 'column')) return false
  const outside = zone
    ? others.filter((element) => !zone.contains(element))
    : others
  const reached = pickElement(current, outside, direction)
  if (!reached) return false
  focusOn(getEntry(reached, candidates), isFast)
  return true
}
