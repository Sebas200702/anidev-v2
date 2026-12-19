/**
 * Keyboard listener on a container that is not itself a control.
 *
 * @module domains/player/components/QueueDrawer/use-element-keys
 * @remarks
 * Panels, dialogs and the reader root handle keys for everything inside
 * them (Escape, arrows) while being plain containers. A native `keydown`
 * listener on the element keeps that without putting handlers on a
 * non-interactive JSX element; focus still lands inside through the
 * controls, or on the element itself when it opts into the tab order.
 */
import { type RefObject, useEffect } from 'react'

/** Options of {@link useElementKeys}. */
export interface ElementKeysOptions {
  /** Listen only while the element is mounted and active (default `true`). */
  isActive?: boolean
  /** Put the element in the tab order so it can take focus (reader root). */
  isTabStop?: boolean
}

/** Runs `onKeyDown` for key presses inside the element behind `ref`. */
export function useElementKeys(
  ref: RefObject<HTMLElement | null>,
  onKeyDown: (event: KeyboardEvent) => void,
  { isActive = true, isTabStop = false }: Readonly<ElementKeysOptions> = {}
) {
  useEffect(() => {
    const element = ref.current
    if (!isActive || !element) return
    if (isTabStop) element.tabIndex = 0
    element.addEventListener('keydown', onKeyDown)
    return () => element.removeEventListener('keydown', onKeyDown)
  }, [ref, onKeyDown, isActive, isTabStop])
}
