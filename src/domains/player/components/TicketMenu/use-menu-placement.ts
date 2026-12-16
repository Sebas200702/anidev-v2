/**
 * Viewport-aware placement for the player dropdown menus.
 *
 * @module domains/player/components/TicketMenu/use-menu-placement
 * @remarks
 * Menus open downward by default. When the space below the trigger cannot hold
 * the menu and there is more room above, they flip upward; when the menu would
 * cross the right viewport edge it aligns to the trigger's right edge. The
 * viewport is the reference, which is also the fullscreen element's box.
 */
import { type RefObject, useLayoutEffect, useState } from 'react'
import {
  FALLBACK_MENU_HEIGHT,
  FALLBACK_MENU_WIDTH,
  HEADER_SELECTOR,
  MENU_GAP,
} from './constants'

/** Where a menu sits relative to its trigger. */
export interface MenuPosition {
  vertical: 'top' | 'bottom'
  horizontal: 'left' | 'right'
  /** Set when neither side fits the whole menu: the room of the chosen side. */
  maxHeight?: number
}

/** Measurements needed to pick a position. */
export interface PlacementInput {
  triggerTop: number
  triggerBottom: number
  triggerLeft: number
  menuHeight: number
  menuWidth: number
  viewportHeight: number
  viewportWidth: number
  /** Bottom edge of the sticky header: nothing may be placed above it. */
  topInset?: number
}

/** Pure placement decision. */
export function computeMenuPosition(input: PlacementInput): MenuPosition {
  const below = input.viewportHeight - input.triggerBottom - MENU_GAP
  const above = input.triggerTop - MENU_GAP - (input.topInset ?? 0)
  const fitsBelow = below >= input.menuHeight
  const fitsAbove = above >= input.menuHeight
  const isUpward = fitsBelow ? false : fitsAbove || above > below
  const room = Math.max(0, Math.floor(isUpward ? above : below))
  const overflowsRight =
    input.triggerLeft + input.menuWidth > input.viewportWidth
  return {
    vertical: isUpward ? 'top' : 'bottom',
    horizontal: overflowsRight ? 'right' : 'left',
    maxHeight: input.menuHeight > room ? room : undefined,
  }
}

/** Tailwind classes that anchor the menu for a position. */
export function getMenuPositionClass(position: MenuPosition): string {
  const vertical =
    position.vertical === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
  const horizontal = position.horizontal === 'right' ? 'right-0' : 'left-0'
  return `${vertical} ${horizontal}`
}

/** Bottom edge of the visible sticky header, 0 when there is none. */
const getHeaderInset = (): number =>
  Math.max(
    0,
    document.querySelector(HEADER_SELECTOR)?.getBoundingClientRect().bottom ?? 0
  )

/** Full content height: `scrollHeight` survives an applied `max-height`. */
const getNaturalHeight = (menu: HTMLElement | null): number =>
  Math.max(menu?.offsetHeight ?? 0, menu?.scrollHeight ?? 0) ||
  FALLBACK_MENU_HEIGHT

/**
 * Resolves the menu position while it is open, before paint (no flicker), and
 * again on window resize and scroll. `forced` pins the vertical side.
 */
export function useMenuPlacement(
  isOpen: boolean,
  triggerRef: RefObject<HTMLElement | null>,
  menuRef: RefObject<HTMLElement | null>,
  forced: 'auto' | 'top' | 'bottom' = 'auto'
): MenuPosition {
  const [position, setPosition] = useState<MenuPosition>({
    vertical: forced === 'top' ? 'top' : 'bottom',
    horizontal: 'left',
  })

  useLayoutEffect(() => {
    if (!isOpen) return
    const update = () => {
      const trigger = triggerRef.current?.getBoundingClientRect()
      if (!trigger) return
      const next = computeMenuPosition({
        triggerTop: trigger.top,
        triggerBottom: trigger.bottom,
        triggerLeft: trigger.left,
        menuHeight: getNaturalHeight(menuRef.current),
        menuWidth: menuRef.current?.offsetWidth || FALLBACK_MENU_WIDTH,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
        topInset: getHeaderInset(),
      })
      const vertical = forced === 'auto' ? next.vertical : forced
      const { horizontal, maxHeight } = next
      setPosition((prev) =>
        prev.vertical === vertical &&
        prev.horizontal === horizontal &&
        prev.maxHeight === maxHeight
          ? prev
          : { vertical, horizontal, maxHeight }
      )
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [isOpen, forced, triggerRef, menuRef])

  return position
}
