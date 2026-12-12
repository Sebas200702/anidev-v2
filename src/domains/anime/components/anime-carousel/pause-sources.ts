/**
 * What holds the carousel autoplay besides the pause button.
 *
 * @module domains/anime/components/anime-carousel/pause-sources
 * @remarks
 * - **Hover** (mouse only): reading a slide should not be cut short.
 * - **Keyboard focus** (`:focus-visible` only): a click or tap also focuses
 *   the tab, arrow or button it hit, and that focus used to hold the
 *   carousel until the user clicked somewhere else, so autoplay looked
 *   stuck after any interaction.
 * - **Hidden page**: background tabs throttle timers while the CSS progress
 *   bar keeps its own clock, so a returning user saw a full bar and no
 *   change. Holding freezes both (`data-paused`) and resumes them together.
 */
import type { Autoplay } from './autoplay'

const isKeyboardFocus = (event: Event) =>
  Boolean((event.target as Element | null)?.matches?.(':focus-visible'))

/**
 * Wires the hover, keyboard-focus and page-visibility holds.
 *
 * @param root - The carousel section
 * @param autoplay - Its timer
 * @returns Removes every listener it added
 */
export const bindPauseSources = (
  root: HTMLElement,
  autoplay: Autoplay
): (() => void) => {
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') autoplay.hold('hover')
  }
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') autoplay.release('hover')
  }
  const onFocusIn = (event: FocusEvent) => {
    if (isKeyboardFocus(event)) autoplay.hold('focus')
  }
  const onFocusOut = () => autoplay.release('focus')
  const onVisibility = () => {
    if (document.hidden) autoplay.hold('hidden')
    else autoplay.release('hidden')
  }

  const rootListeners = [
    ['pointerenter', onEnter],
    ['pointerleave', onLeave],
    ['focusin', onFocusIn],
    ['focusout', onFocusOut],
  ] as const
  for (const [type, handler] of rootListeners) {
    root.addEventListener(type, handler as EventListener)
  }
  document.addEventListener('visibilitychange', onVisibility)
  onVisibility()

  return () => {
    for (const [type, handler] of rootListeners) {
      root.removeEventListener(type, handler as EventListener)
    }
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
