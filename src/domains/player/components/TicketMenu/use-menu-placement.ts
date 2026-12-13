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

/** `max-h-80` of the menu panel, used until the real height is measurable. */
export const FALLBACK_MENU_HEIGHT = 320
/** Smallest menu width (`min-w-52`), used when the width is unmeasurable. */
export const FALLBACK_MENU_WIDTH = 208
const GAP = 8

/** Where a menu sits relative to its trigger. */
export interface MenuPosition {
  vertical: 'top' | 'bottom'
  horizontal: 'left' | 'right'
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
}

/** Pure placement decision. */
export function computeMenuPosition(input: PlacementInput): MenuPosition {
  const below = input.viewportHeight - input.triggerBottom - GAP
  const above = input.triggerTop - GAP
  const needsFlip = below < input.menuHeight && above > below
  const overflowsRight =
    input.triggerLeft + input.menuWidth > input.viewportWidth
  return {
    vertical: needsFlip ? 'top' : 'bottom',
    horizontal: overflowsRight ? 'right' : 'left',
  }
}

/** Tailwind classes that anchor the menu for a position. */
export function getMenuPositionClass(position: MenuPosition): string {
  const vertical =
    position.vertical === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
  const horizontal = position.horizontal === 'right' ? 'right-0' : 'left-0'
  return `${vertical} ${horizontal}`
}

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
        menuHeight: menuRef.current?.offsetHeight || FALLBACK_MENU_HEIGHT,
        menuWidth: menuRef.current?.offsetWidth || FALLBACK_MENU_WIDTH,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
      })
      const vertical = forced === 'auto' ? next.vertical : forced
      setPosition((prev) =>
        prev.vertical === vertical && prev.horizontal === next.horizontal
          ? prev
          : { vertical, horizontal: next.horizontal }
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
